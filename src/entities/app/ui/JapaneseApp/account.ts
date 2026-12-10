import { deckData, DeckData, SavedDeckData, useDeck, withStarterData } from './model';

const guestDeckKey = 'nihongo-guest-deck';
const legacyKey = 'nailyav-japanese-deck';

export interface Account {
    login: string;
    deck: DeckData | null;
    revision: number;
}

export class ApiError extends Error {
    constructor(readonly status: number, message: string) {
        super(message);
    }
}

export async function api<T>(route: string, method = 'GET', data?: object): Promise<T> {
    let response: Response;
    try {
        response = await fetch(`/api/japanese/${route}`, {
            method,
            headers: data ? { 'Content-Type': 'application/json' } : undefined,
            body: data ? JSON.stringify(data) : undefined,
        });
    } catch {
        throw new ApiError(0, 'Локальный сервер недоступен.');
    }

    let value: T & { error?: string };
    try {
        value = await response.json();
    } catch {
        throw new ApiError(response.status, 'Локальный сервер недоступен.');
    }
    if (!response.ok) throw new ApiError(response.status, value?.error ?? 'Не удалось выполнить запрос.');
    return value;
}

function readStoredDeck(storage: 'sessionStorage' | 'localStorage', key: string): DeckData | undefined {
    try {
        const raw = window[storage].getItem(key);
        if (!raw) return undefined;
        const parsed = JSON.parse(raw);
        const saved = (parsed.state ?? parsed) as SavedDeckData;
        const deck = deckData(withStarterData(saved));
        if (storage === 'sessionStorage' && saved.textbookExamplesVersion !== deck.textbookExamplesVersion) {
            try {
                window[storage].setItem(key, JSON.stringify(deck));
            } catch {
                // The migrated deck is still available for this session.
            }
        }
        return deck;
    } catch {
        return undefined;
    }
}

export function guestDeck() {
    return readStoredDeck('sessionStorage', guestDeckKey);
}

export function importableDeck() {
    return guestDeck() ?? readStoredDeck('localStorage', legacyKey);
}

export function saveGuestDeck() {
    window.sessionStorage.setItem(guestDeckKey, JSON.stringify(deckData(useDeck.getState())));
}

export function loadDeck(saved?: SavedDeckData | null) {
    useDeck.setState(withStarterData(saved ?? undefined));
}

type PendingSave = {
    revision: number;
    deck: DeckData;
    sending?: DeckData | true;
};

const pendingSaveKey = (login: string) => `nihongo-pending-deck:${login}`;

function readPendingSave(login: string): PendingSave | undefined {
    try {
        const raw = window.sessionStorage.getItem(pendingSaveKey(login));
        return raw ? JSON.parse(raw) : undefined;
    } catch {
        return undefined;
    }
}

function writePendingSave(login: string, pending?: PendingSave) {
    try {
        if (pending) window.sessionStorage.setItem(pendingSaveKey(login), JSON.stringify(pending));
        else window.sessionStorage.removeItem(pendingSaveKey(login));
    } catch {
        // A storage error must not prevent saving to the server.
    }
}

export function loadAccountDeck(account: Account, discardPending = false) {
    if (discardPending) writePendingSave(account.login);
    loadDeck(discardPending ? account.deck : readPendingSave(account.login)?.deck ?? account.deck);
}

export type SaveStatus = { state: 'idle' | 'saving' | 'saved' | 'error' | 'conflict'; message?: string };

export function warnBeforeLeaving(event: BeforeUnloadEvent) {
    event.preventDefault();
    event.returnValue = true;
}

export function syncAccount(account: Account, onStatus: (status: SaveStatus) => void) {
    const pending = readPendingSave(account.login);
    const pendingRequest = pending?.sending === true ? pending.deck : pending?.sending;
    let revision = account.revision;
    let lastSaved = account.deck ? JSON.stringify(account.deck) : '';
    let queued = JSON.stringify(deckData(useDeck.getState()));
    let sending = pending?.revision === revision && pendingRequest ? JSON.stringify(pendingRequest) : undefined;
    // A request can reach the server just before a reload, without delivering its response.
    const stalePending = pending && pending.revision !== revision && queued !== lastSaved &&
        !(pending.revision + 1 === revision && pendingRequest && JSON.stringify(pendingRequest) === lastSaved);
    let conflict = Boolean(stalePending);
    let inFlight: Promise<boolean> | undefined;
    let observing = true;
    const unloadWarning = (event: BeforeUnloadEvent) => warnBeforeLeaving(event);

    function report(status: SaveStatus) {
        if (observing) onStatus(status);
    }

    function persist() {
        if (!observing) return;
        if (sending || queued !== lastSaved) window.addEventListener('beforeunload', unloadWarning);
        else window.removeEventListener('beforeunload', unloadWarning);
        if (stalePending) {
            writePendingSave(account.login, { ...pending, deck: JSON.parse(queued), sending: pendingRequest });
        } else if (sending || queued !== lastSaved) {
            writePendingSave(account.login, {
                revision,
                deck: JSON.parse(queued),
                sending: sending === queued ? true : sending ? JSON.parse(sending) : undefined,
            });
        } else {
            writePendingSave(account.login);
        }
    }

    async function saveSnapshot(snapshot: string) {
        try {
            return await api<{ revision: number }>('deck', 'PUT', {
                login: account.login, revision, deck: JSON.parse(snapshot),
            });
        } catch (error) {
            if (!(error instanceof ApiError) || error.status !== 409) throw error;
            const latest = await api<Account | null>('session');
            if (latest?.login === account.login && latest.revision === revision + 1 && JSON.stringify(latest.deck) === snapshot) {
                return latest;
            }
            throw error;
        }
    }

    function flush(): Promise<boolean> {
        if (!observing) return Promise.resolve(false);
        if (conflict) {
            persist();
            report({ state: 'conflict', message: 'Словарь изменился в другой вкладке.' });
            return Promise.resolve(false);
        }
        if (inFlight) {
            persist();
            return inFlight;
        }
        if (!sending && queued === lastSaved) {
            persist();
            return Promise.resolve(true);
        }

        report({ state: 'saving' });
        inFlight = (async () => {
            try {
                while (observing && (sending || queued !== lastSaved)) {
                    const snapshot = sending ?? queued;
                    sending = snapshot;
                    persist();
                    const saved = await saveSnapshot(snapshot);
                    revision = saved.revision;
                    lastSaved = snapshot;
                    sending = undefined;
                    persist();
                }
                report({ state: 'saved' });
                return true;
            } catch (error) {
                conflict = error instanceof ApiError && error.status === 409;
                report({
                    state: conflict ? 'conflict' : 'error',
                    message: error instanceof Error ? error.message : 'Не удалось сохранить словарь.',
                });
                return false;
            } finally {
                inFlight = undefined;
            }
        })();
        return inFlight;
    }

    const unsubscribe = useDeck.subscribe((state, previous) => {
        if (['words', 'kanji', 'collections', 'deletedStarterWords', 'deletedKanji'].every((key) =>
            state[key as keyof DeckData] === previous[key as keyof DeckData]
        )) return;
        queued = JSON.stringify(deckData(state));
        void flush();
    });

    void flush();
    return {
        flush,
        stop() {
            observing = false;
            unsubscribe();
            window.removeEventListener('beforeunload', unloadWarning);
        },
    };
}
