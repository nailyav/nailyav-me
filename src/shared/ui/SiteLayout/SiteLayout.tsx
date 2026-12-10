import React, { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router-dom';
import { AccountMenu } from '../../../widgets/Header/AccountMenu';
import styles from './SiteLayout.module.scss';

const themeKey = 'nailyav-theme';

function readTheme() {
    try {
        return localStorage.getItem(themeKey) === 'light' ? 'light' : 'dark';
    } catch {
        return 'dark';
    }
}

export function SiteLayout() {
    const [theme, setTheme] = useState(readTheme);
    const dark = theme === 'dark';
    const nextThemeLabel = dark ? 'Включить светлую тему' : 'Включить тёмную тему';

    useEffect(() => {
        function syncTheme(event: StorageEvent) {
            if (event.storageArea === localStorage && (event.key === themeKey || event.key === null)) setTheme(readTheme());
        }
        window.addEventListener('storage', syncTheme);
        return () => window.removeEventListener('storage', syncTheme);
    }, []);

    function toggleTheme() {
        const next = dark ? 'light' : 'dark';
        if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            document.startViewTransition(() => flushSync(() => setTheme(next)));
        } else {
            setTheme(next);
        }
        try {
            localStorage.setItem(themeKey, next);
        } catch {
            // The theme still applies in this tab if browser storage is unavailable.
        }
    }

    return (
        <div className={styles.site} data-theme={theme} lang="ru">
            <header className={styles.header}>
                <div className={`${styles.container} ${styles.headerInner}`}>
                    <Link to="/" className={styles.brand} aria-label="nailyav — главная">
                        <span className={styles.brandMark} aria-hidden="true">✳︎</span>
                        nailyav<span className={styles.brandDot}>.</span>
                    </Link>
                    <nav className={styles.nav} aria-label="Основная навигация">
                        <NavLink to="/portfolio">Портфолио</NavLink>
                        <NavLink to="/apps">Приложения</NavLink>
                    </nav>
                    <div className={styles.accountSlot}>
                        <button type="button" className={`${styles.accountButton} ${styles.themeToggle}`}
                            aria-label={nextThemeLabel} title={nextThemeLabel} onClick={toggleTheme}>
                            <span className={styles.themeIcon} aria-hidden="true">
                                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                                    {dark ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M19 5l-1 1M6 18l-1 1" /></>
                                        : <path d="M20.5 15.2A8.7 8.7 0 0 1 8.8 3.5 8.8 8.8 0 1 0 20.5 15.2Z" />}
                                </svg>
                            </span>
                        </button>
                        <AccountMenu controlClassName={styles.accountButton} menuClassName={styles.accountMenu} />
                    </div>
                </div>
            </header>
            <Outlet />
            <ScrollRestoration />
        </div>
    );
}
