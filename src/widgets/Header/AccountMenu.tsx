import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useMatch } from 'react-router-dom';
import { useAppSession } from '../../app/auth/AppSession';
import { appLoginPath } from '../../app/auth/returnPath';
import styles from './Header.module.scss';
import navStyles from '../../shared/ui/HeaderNavLink/HeaderNavLink.module.scss';

interface AccountMenuProps {
    controlClassName?: string;
    menuClassName?: string;
}

export function AccountMenu({ controlClassName, menuClassName }: AccountMenuProps) {
    const { session, logout } = useAppSession();
    const { pathname, search, hash } = useLocation();
    const onLoginPage = useMatch('/login');
    const menu = useRef<HTMLDetailsElement>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        function dismiss(event: PointerEvent) {
            const details = menu.current;
            if (details?.open && event.target instanceof Node && !details.contains(event.target)) details.open = false;
        }

        document.addEventListener('pointerdown', dismiss);
        return () => document.removeEventListener('pointerdown', dismiss);
    }, []);

    if (session.kind === 'loading') return null;
    if (session.kind === 'guest') {
        return onLoginPage ? null : (
            <Link to={appLoginPath(pathname + search + hash)} className={controlClassName ?? `${navStyles.link} ${styles.signIn}`}>
                Войти
            </Link>
        );
    }

    async function signOut() {
        setBusy(true);
        setError('');
        try {
            if (!await logout()) {
                setError('Сначала сохраните изменения в словаре 日本語.');
            }
        } catch (reason) {
            setError(reason instanceof Error ? reason.message : 'Не удалось выйти.');
        } finally {
            setBusy(false);
        }
    }

    return (
        <details className={menuClassName ? `${styles.account} ${menuClassName}` : styles.account} ref={menu} onKeyDown={(event) => {
            if (event.key !== 'Escape' || !event.currentTarget.open) return;
            event.preventDefault();
            event.currentTarget.open = false;
            event.currentTarget.querySelector('summary')?.focus();
        }}>
            <summary className={controlClassName ?? navStyles.link}>{session.account.login}</summary>
            <div className={styles.accountDropdown}>
                <button type="button" disabled={busy} onClick={signOut}>
                    <span>Выйти</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
                        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M10 5H4v14h6M9 12h12m-4-4 4 4-4 4" />
                    </svg>
                </button>
                {error && <p role="alert">{error}</p>}
            </div>
        </details>
    );
}
