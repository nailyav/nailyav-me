import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowIcon } from '../../shared/ui/Icons';
import site from '../../shared/ui/SiteLayout/SiteLayout.module.scss';
import { ToolCards } from '../../widgets/ToolCards/ToolCards';
import styles from './AppsPage.module.scss';

export const AppsPage: React.FC = () => (
    <main className={`${site.container} ${styles.page}`}>
        <Link to="/" className={site.back}>
            <ArrowIcon style={{ transform: 'rotate(180deg)' }} /> На главную
        </Link>
        <div className={styles.heading}>
            <h1>Мини-приложения<span>.</span></h1>
            <p>Инструменты для работы и учёбы, которые можно открыть прямо в браузере.</p>
        </div>
        <ToolCards />
    </main>
);
