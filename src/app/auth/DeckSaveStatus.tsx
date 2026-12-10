import React, { useState } from 'react';
import { useAppSession } from './AppSession';
import styles from './AppAuth.module.scss';

export function DeckSaveStatus() {
    const { session, saveStatus, retry, reloadFromServer } = useAppSession();
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    if (saveStatus.state === 'idle' && !error) return null;

    async function run(action: () => Promise<unknown>) {
        setBusy(true);
        setError('');
        try {
            await action();
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'Не удалось выполнить запрос.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <div className={styles.accountBar}>
            {saveStatus.state === 'saving' && <span role="status">Синхронизация…</span>}
            {saveStatus.state === 'saved' && <span role="status">Сохранено</span>}
            {(saveStatus.state === 'error' || saveStatus.state === 'conflict') && (
                <>
                    <span role="alert" className={styles.error}>{saveStatus.message}</span>
                    {session.kind === 'account' && (saveStatus.state === 'conflict'
                        ? <button type="button" disabled={busy} onClick={() => void run(reloadFromServer)}>Загрузить словарь с сервера</button>
                        : <button type="button" disabled={busy} onClick={retry}>Повторить сохранение</button>)}
                </>
            )}
            {error && <span role="alert" className={styles.error}>{error}</span>}
        </div>
    );
}
