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
        return deckData(withStarterData((parsed.state ?? parsed) as SavedDeckData));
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

export type SaveStatus = { state: 'idle' | 'saving' | 'saved' | 'error' | 'conflict'; message?: string };

export function syncAccount(account: Account, onStatus: (status: SaveStatus) => void) {
    let revision = account.revision;
    let lastSaved = account.deck ? JSON.stringify(account.deck) : '';
    let queued = JSON.stringify(deckData(useDeck.getState()));
    let inFlight: Promise<boolean> | undefined;
    let observing = true;

    function report(status: SaveStatus) {
        if (observing) onStatus(status);
    }

    function flush(): Promise<boolean> {
        if (inFlight) return inFlight;
        if (queued === lastSaved) return Promise.resolve(true);

        report({ state: 'saving' });
        inFlight = (async () => {
            try {
                while (queued !== lastSaved) {
                    const snapshot = queued;
                    const saved = await api<{ revision: number }>('deck', 'PUT', {
                        login: account.login, revision, deck: JSON.parse(snapshot),
                    });
                    revision = saved.revision;
                    lastSaved = snapshot;
                }
                report({ state: 'saved' });
                return true;
            } catch (error) {
                report({
                    state: error instanceof ApiError && error.status === 409 ? 'conflict' : 'error',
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
        },
    };
}
