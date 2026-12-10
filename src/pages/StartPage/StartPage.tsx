import React from 'react';
import { HeaderNavLink } from 'shared';
import styles from './StartPage.module.scss';

export const StartPage: React.FC = () => (
    <main className={styles.page}>
        <h1>nailyav</h1>
        <div className={styles.actions}>
            <HeaderNavLink name="Портфолио" to="/portfolio" className={styles.primary} />
            <HeaderNavLink name="Мини-приложения" to="/apps" className={styles.secondary} />
        </div>
    </main>
);
