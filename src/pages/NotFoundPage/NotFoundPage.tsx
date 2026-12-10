import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowIcon } from '../../shared/ui/Icons';
import site from '../../shared/ui/SiteLayout/SiteLayout.module.scss';
import styles from './NotFoundPage.module.scss';

export function NotFoundPage({ app = false, backTo = '/' }: { app?: boolean; backTo?: string }) {
    const destination = app ? 'К приложениям' : backTo.endsWith('#projects') ? 'К проектам' : backTo === '/portfolio' ? 'К портфолио' : 'На главную';
    return (
        <main className={`${site.container} ${styles.page}`}>
            <section className={styles.panel} aria-labelledby="not-found-title">
                <p className={styles.code}>404</p>
                <h1 id="not-found-title">{app ? 'Приложение не найдено' : 'Страница не найдена'}</h1>
                <p>Проверь адрес или воспользуйся ссылкой ниже.</p>
                <Link to={backTo} className={`${site.button} ${site.primary}`}>
                    {destination} <ArrowIcon />
                </Link>
            </section>
        </main>
    );
}
