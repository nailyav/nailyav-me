const { createServer } = require('node:http');
const { createHash, randomBytes, scrypt, timingSafeEqual } = require('node:crypto');
const { promisify } = require('node:util');
const { mkdirSync } = require('node:fs');
const { dirname, resolve } = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const deriveKey = promisify(scrypt);
const cookieName = 'nihongo_session';
const sessionAge = 30 * 24 * 60 * 60;
const maxBody = 2 * 1024 * 1024;

class RequestError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

function send(response, status, body, headers = {}) {
    response.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...headers,
    });
    response.end(JSON.stringify(body));
}

async function readJson(request) {
    if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
        throw new RequestError(415, 'Ожидается JSON.');
    }

    const chunks = [];
    let size = 0;
    for await (const chunk of request.iterator({ destroyOnReturn: false })) {
        size += chunk.length;
        if (size > maxBody) {
            request.resume();
            throw new RequestError(413, 'Размер словаря превышает 2 МБ.');
        }
        chunks.push(chunk);
    }
    try {
        const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (value && typeof value === 'object' && !Array.isArray(value)) return value;
    } catch {
        // Respond uniformly to invalid JSON and values of the wrong type.
    }
    throw new RequestError(400, 'Некорректные данные.');
}

const hashToken = (token) => createHash('sha256').update(token).digest('hex');
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isText = (value) => typeof value === 'string';
const hasTextFields = (value, fields) => isRecord(value) && fields.every((field) => isText(value[field]));
const isKanji = (value) => isText(value) && /^\p{Unified_Ideograph}$/u.test(value);
const parts = new Set(['noun', 'verb', 'adjective', 'adverb', 'particle', 'pronoun', 'determiner', 'conjunction', 'expression', 'other']);

function isDeck(deck) {
    return isRecord(deck) &&
        isRecord(deck.words) && Object.entries(deck.words).every(([id, word]) =>
            hasTextFields(word, ['id', 'text', 'kana', 'translation', 'part', 'verbGroup', 'lesson']) &&
            word.id === id && parts.has(word.part) && isRecord(word.readings) &&
            Object.values(word.readings).every((reading) =>
                hasTextFields(reading, ['reading', 'type']) && ['', 'on', 'kun'].includes(reading.type)
            )
        ) &&
        isRecord(deck.kanji) && Object.entries(deck.kanji).every(([character, card]) =>
            isKanji(character) && hasTextFields(card, ['character', 'translation']) && card.character === character &&
            ['on', 'kun', 'lesson'].every((field) => card[field] === undefined || isText(card[field]))
        ) &&
        Array.isArray(deck.collections) && deck.collections.every((collection) =>
            hasTextFields(collection, ['id', 'name', 'kind']) && ['word', 'kanji'].includes(collection.kind) &&
            Array.isArray(collection.cards) && collection.cards.every((card) =>
                hasTextFields(card, ['kind', 'id']) && card.kind === collection.kind &&
                (Object.hasOwn(card.kind === 'word' ? deck.words : deck.kanji, card.id) ||
                    // Personal collections can reference a word from the bundled shared catalog.
                    (card.kind === 'word' && /^starter:.+:.+$/u.test(card.id)))
            )
        ) &&
        Array.isArray(deck.deletedStarterWords) && deck.deletedStarterWords.every(isText) &&
        (deck.deletedKanji === undefined || (Array.isArray(deck.deletedKanji) && deck.deletedKanji.every(isKanji))) &&
        (deck.kanjiCatalogVersion === undefined || deck.kanjiCatalogVersion === 2) &&
        (deck.textbookExamplesVersion === undefined || deck.textbookExamplesVersion === 1);
}

function authInput(body, registering) {
    const login = typeof body.login === 'string' ? body.login.trim().toLowerCase() : '';
    const { password } = body;
    if (!/^[a-z0-9_.-]{3,40}$/.test(login) || typeof password !== 'string' ||
        password.length < (registering ? 8 : 1) || password.length > 128) {
        throw new RequestError(400, 'Логин должен содержать 3–40 латинских букв, цифр или знаков ._-. Пароль должен содержать 8–128 символов.');
    }
    return { login, password };
}

function createJapaneseServer({ filename, secureCookies = false }) {
    if (filename !== ':memory:') mkdirSync(dirname(filename), { recursive: true, mode: 0o700 });
    const db = new DatabaseSync(filename);
    db.exec(`
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY,
            login TEXT NOT NULL UNIQUE,
            salt TEXT NOT NULL,
            password_hash TEXT NOT NULL,
            deck TEXT,
            revision INTEGER NOT NULL DEFAULT 0
        ) STRICT;
        CREATE TABLE IF NOT EXISTS sessions (
            token_hash TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            expires_at INTEGER NOT NULL
        ) STRICT;
    `);

    const findUser = db.prepare('SELECT * FROM users WHERE login = ?');
    const createUser = db.prepare('INSERT INTO users (login, salt, password_hash, deck) VALUES (?, ?, ?, ?)');
    const createSession = db.prepare('INSERT INTO sessions VALUES (?, ?, ?)');
    const deleteSession = db.prepare('DELETE FROM sessions WHERE token_hash = ?');
    const pruneSessions = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');
    const sessionUser = db.prepare(`
        SELECT users.id, users.login, users.deck, users.revision FROM sessions
        JOIN users ON users.id = sessions.user_id
        WHERE token_hash = ? AND expires_at > ?
    `);
    const updateDeck = db.prepare('UPDATE users SET deck = ?, revision = revision + 1 WHERE id = ? AND revision = ?');
    const attempts = new Map();

    function checkRate(request) {
        const now = Date.now();
        for (const [key, entry] of attempts) if (entry.until <= now) attempts.delete(key);
        const key = request.socket.remoteAddress;
        const entry = attempts.get(key) ?? { count: 0, until: now + 60_000 };
        if (entry.count >= 20) throw new RequestError(429, 'Слишком много попыток. Попробуйте через минуту.');
        entry.count++;
        attempts.set(key, entry);
    }

    function readToken(request) {
        const pair = request.headers.cookie?.split(';').map((item) => item.trim())
            .find((item) => item.startsWith(`${cookieName}=`));
        const token = pair?.slice(cookieName.length + 1);
        return token && /^[a-f0-9]{64}$/.test(token) ? hashToken(token) : undefined;
    }

    function cookie(token, age) {
        return `${cookieName}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secureCookies ? '; Secure' : ''}`;
    }

    function account(user) {
        return { login: user.login, revision: user.revision, deck: user.deck ? JSON.parse(user.deck) : null };
    }

    function signIn(request, response, user, status) {
        const now = Date.now();
        pruneSessions.run(now);
        const previous = readToken(request);
        if (previous) deleteSession.run(previous);
        const token = randomBytes(32).toString('hex');
        createSession.run(hashToken(token), user.id, now + sessionAge * 1000);
        send(response, status, account(user), { 'Set-Cookie': cookie(token, sessionAge) });
    }

    const server = createServer(async (request, response) => {
        try {
            const path = request.url?.split('?')[0];
            const token = readToken(request);
            const user = token ? sessionUser.get(token, Date.now()) : undefined;

            if (request.method === 'GET' && path === '/api/japanese/session') {
                return send(response, 200, user ? account(user) : null);
            }
            if (request.method === 'POST' && path === '/api/japanese/logout') {
                await readJson(request);
                if (token) deleteSession.run(token);
                return send(response, 200, null, { 'Set-Cookie': cookie('', 0) });
            }
            if (request.method === 'POST' && ['/api/japanese/register', '/api/japanese/login'].includes(path)) {
                checkRate(request);
                const body = await readJson(request);
                const registering = path.endsWith('/register');
                const { login, password } = authInput(body, registering);
                if (registering) {
                    const deck = body.deck ?? null;
                    if (deck !== null && !isDeck(deck)) throw new RequestError(400, 'Не удалось прочитать словарь.');
                    const salt = randomBytes(16).toString('hex');
                    const hash = await deriveKey(password, salt, 64);
                    if (findUser.get(login)) throw new RequestError(409, 'Этот логин уже занят.');
                    const saved = deck ? JSON.stringify(deck) : null;
                    const { lastInsertRowid: id } = createUser.run(login, salt, hash.toString('hex'), saved);
                    return signIn(request, response, { id, login, deck: saved, revision: 0 }, 201);
                }

                const existing = findUser.get(login);
                const hash = await deriveKey(password, existing?.salt ?? 'nihongo-login-fallback', 64);
                if (!existing || !timingSafeEqual(hash, Buffer.from(existing.password_hash, 'hex'))) {
                    throw new RequestError(401, 'Неверный логин или пароль.');
                }
                return signIn(request, response, existing, 200);
            }
            if (request.method === 'PUT' && path === '/api/japanese/deck') {
                if (!user) throw new RequestError(401, 'Войдите снова, чтобы сохранить словарь.');
                const { deck, revision, login } = await readJson(request);
                if (login !== user.login) throw new RequestError(401, 'Аккаунт изменился. Войдите снова.');
                if (!Number.isSafeInteger(revision) || revision < 0 || !isDeck(deck)) {
                    throw new RequestError(400, 'Не удалось прочитать словарь.');
                }
                const { changes } = updateDeck.run(JSON.stringify(deck), user.id, revision);
                if (!changes) throw new RequestError(409, 'Словарь изменился в другой вкладке.');
                return send(response, 200, { revision: revision + 1 });
            }
            return send(response, 404, { error: 'Маршрут не найден.' });
        } catch (error) {
            if (!(error instanceof RequestError)) console.error(error);
            if (!response.headersSent && !response.destroyed) {
                send(response, error.status ?? 500, { error: error.status ? error.message : 'Ошибка локального сервера.' });
            }
        }
    });

    server.once('close', () => db.close());
    return server;
}

if (require.main === module) {
    const port = Number(process.env.JAPANESE_API_PORT ?? 8001);
    const filename = resolve(process.env.JAPANESE_DB_PATH ?? '.local/nihongo.sqlite');
    createJapaneseServer({ filename }).listen(port, '127.0.0.1', () => {
        console.log(`日本語 API: http://127.0.0.1:${port}`);
    });
}

module.exports = { createJapaneseServer };
