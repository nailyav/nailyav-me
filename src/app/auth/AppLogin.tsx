import React, { FormEvent, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { importableDeck } from '../../entities/app/ui/JapaneseApp/account';
import { useAppSession } from './AppSession';
import { ArrowIcon } from '../../shared/ui/Icons';
import { appDestination } from './returnPath';
import site from '../../shared/ui/SiteLayout/SiteLayout.module.scss';
import styles from './AppAuth.module.scss';

export function AppLogin() {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const destination = appDestination(params.get('next'));
    const backTo = /^\/portfolio(?:[/?#]|$)/i.test(destination) ? '/portfolio#mini-apps' : '/apps';
    const { session, error: sessionError, authenticate } = useAppSession();
    const [registering, setRegistering] = useState(false);
    const [login, setLogin] = useState('');
    const [password, setPassword] = useState('');
    const [importPrevious, setImportPrevious] = useState(true);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const previous = useMemo(() => registering ? importableDeck() : undefined, [registering]);

    if (session.kind === 'account') return <Navigate replace to={destination} />;
    if (session.kind === 'loading') return <p className={styles.loading} role="status">Проверяю вход…</p>;

    async function submit(event: FormEvent) {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
            await authenticate(registering, login, password, registering && importPrevious ? previous : undefined);
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'Не удалось войти.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <main className={styles.login} aria-labelledby="app-auth-title">
            <Link to={backTo} replace className={site.back}>
                <ArrowIcon style={{ transform: 'rotate(180deg)' }} />
                К приложениям
            </Link>
            <section className={styles.loginPanel}>
                <div className={styles.loginHeading}>
                    <h1 id="app-auth-title">{registering ? 'Создать аккаунт' : 'Войти в аккаунт'}</h1>
                    <p>Сохраняй карточки японского и открывай свой словарь на других устройствах.</p>
                </div>
                <div className={styles.modes} role="group" aria-label="Аккаунт">
                    <button type="button" disabled={busy} aria-pressed={!registering} onClick={() => { setRegistering(false); setError(''); }}>Вход</button>
                    <button type="button" disabled={busy} aria-pressed={registering} onClick={() => { setRegistering(true); setError(''); }}>Регистрация</button>
                </div>
                <form onSubmit={submit} aria-busy={busy}>
                    <label>Логин
                        <input required minLength={3} maxLength={40} autoComplete="username" autoCapitalize="none"
                            value={login} onChange={(event) => setLogin(event.target.value)} />
                    </label>
                    <label>Пароль
                        <input required type="password" minLength={registering ? 8 : 1} maxLength={128}
                            autoComplete={registering ? 'new-password' : 'current-password'}
                            value={password} onChange={(event) => setPassword(event.target.value)} />
                    </label>
                    {previous && <label className={styles.checkbox}>
                        <input type="checkbox" checked={importPrevious} onChange={(event) => setImportPrevious(event.target.checked)} />
                        Перенести сохранённые карточки 日本語
                    </label>}
                    {(error || sessionError) && <p role="alert" className={styles.error}>{error || sessionError}</p>}
                    <button type="submit" className={styles.primary} disabled={busy}>{busy ? 'Подождите…' : registering ? 'Зарегистрироваться' : 'Войти'}</button>
                    <button type="button" disabled={busy} onClick={() => navigate(destination, { replace: true })}>
                        Продолжить как гость
                    </button>
                </form>
            </section>
        </main>
    );
}
