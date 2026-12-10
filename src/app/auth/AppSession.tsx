import React, { createContext, ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { Account, api, guestDeck, loadAccountDeck, loadDeck, saveGuestDeck, SaveStatus, syncAccount, warnBeforeLeaving } from '../../entities/app/ui/JapaneseApp/account';
import { DeckData, useDeck } from '../../entities/app/ui/JapaneseApp/model';

type Session = { kind: 'loading' } | { kind: 'guest' } | { kind: 'account'; account: Account };

interface AppSessionValue {
    session: Session;
    error: string;
    saveStatus: SaveStatus;
    authenticate: (registering: boolean, login: string, password: string, deck?: DeckData) => Promise<void>;
    logout: () => Promise<boolean>;
    retry: () => void;
    reloadFromServer: () => Promise<void>;
}

const AppSessionContext = createContext<AppSessionValue | undefined>(undefined);

export function useAppSession() {
    const context = useContext(AppSessionContext);
    if (!context) throw new Error('AppSessionProvider is required.');
    return context;
}

export function AppSessionProvider({ children }: { children: ReactNode }) {
    const [session, setSession] = useState<Session>({ kind: 'loading' });
    const [error, setError] = useState('');
    const [saveStatus, setSaveStatus] = useState<SaveStatus>({ state: 'idle' });
    const sync = useRef<ReturnType<typeof syncAccount> | undefined>(undefined);
    const guestSync = useRef<(() => void) | undefined>(undefined);

    useEffect(() => {
        let active = true;
        api<Account | null>('session').then((account) => {
            if (!active) return;
            if (account) loadAccountDeck(account);
            else loadDeck(guestDeck());
            setSession(account ? { kind: 'account', account } : { kind: 'guest' });
        }).catch((reason: Error) => {
            if (!active) return;
            loadDeck(guestDeck());
            setError(reason.message);
            setSession({ kind: 'guest' });
        });
        return () => { active = false; };
    }, []);

    useEffect(() => {
        setSaveStatus({ state: 'idle' });
        if (session.kind === 'account') {
            const watcher = syncAccount(session.account, setSaveStatus);
            sync.current = watcher;
            return () => {
                watcher.stop();
                if (sync.current === watcher) sync.current = undefined;
            };
        }
        if (session.kind === 'guest') {
            const unsubscribe = useDeck.subscribe(() => {
                try {
                    saveGuestDeck();
                    window.removeEventListener('beforeunload', warnBeforeLeaving);
                    setSaveStatus({ state: 'idle' });
                } catch {
                    window.addEventListener('beforeunload', warnBeforeLeaving);
                    setSaveStatus({ state: 'error', message: 'Не удалось сохранить словарь в хранилище вкладки.' });
                }
            });
            const stop = () => {
                unsubscribe();
                window.removeEventListener('beforeunload', warnBeforeLeaving);
            };
            guestSync.current = stop;
            return () => {
                stop();
                if (guestSync.current === stop) guestSync.current = undefined;
            };
        }
    }, [session]);

    async function authenticate(registering: boolean, login: string, password: string, deck?: DeckData) {
        const account = await api<Account>(registering ? 'register' : 'login', 'POST', { login, password, deck });
        guestSync.current?.();
        loadAccountDeck(account);
        setError('');
        setSession({ kind: 'account', account });
    }

    async function logout() {
        setError('');
        if (session.kind === 'account') {
            if (sync.current && !await sync.current.flush()) return false;
            await api<null>('logout', 'POST', {});
            sync.current?.stop();
            loadDeck(guestDeck());
            setSession({ kind: 'guest' });
        }
        return true;
    }

    async function reloadFromServer() {
        const account = await api<Account | null>('session');
        if (!account || session.kind !== 'account' || account.login !== session.account.login) {
            throw new Error('Сессия изменилась. Войдите заново.');
        }
        sync.current?.stop();
        loadAccountDeck(account, true);
        setSession({ kind: 'account', account });
    }

    return (
        <AppSessionContext.Provider value={{
            session, error, saveStatus, authenticate, logout, reloadFromServer,
            retry: () => { void sync.current?.flush(); },
        }}>
            {children}
        </AppSessionContext.Provider>
    );
}
