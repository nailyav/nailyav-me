import React from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useMatch } from 'react-router-dom';
import { AccountMenu } from '../../../widgets/Header/AccountMenu';
import styles from './SiteLayout.module.scss';

export function SiteLayout() {
    const home = useMatch('/');
    return (
        <div className={styles.site} data-dark={!!home} lang="ru">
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
                        <AccountMenu controlClassName={styles.accountButton} menuClassName={styles.accountMenu} />
                    </div>
                </div>
            </header>
            <Outlet />
            <ScrollRestoration />
        </div>
    );
}
