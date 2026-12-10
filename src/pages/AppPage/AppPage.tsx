import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { apps, appComponents } from 'entities';
import { DeckSaveStatus } from '../../app/auth/DeckSaveStatus';
import { useAppSession } from '../../app/auth/AppSession';
import { ArrowIcon } from '../../shared/ui/Icons';
import site from '../../shared/ui/SiteLayout/SiteLayout.module.scss';
import { NotFoundPage } from '../NotFoundPage/NotFoundPage';
import styles from './AppPage.module.scss';

export function AppPage({ portfolio = false }: { portfolio?: boolean }) {
    const backTo = portfolio ? '/portfolio#mini-apps' : '/apps';
    const { session } = useAppSession();
    const { id } = useParams();
    const app = apps.find((app) => app.id === id);

    if (!app) {
        return <NotFoundPage app backTo={backTo} />;
    }
    if (session.kind === 'loading') {
        return <main className={`${site.container} ${styles.page}`}><p role="status">Проверяю вход…</p></main>;
    }

    const Component = appComponents[app.id];
    const isJapanese = app.id === 'japanese';
    const toolbar = isJapanese ? <DeckSaveStatus /> : undefined;

    return (
        <main className={`${site.container} ${styles.page}`} data-japanese-app={isJapanese || undefined}>
            <div className={styles.toolbar}>
                <Link to={backTo} className={site.back}>
                    <ArrowIcon style={{ transform: 'rotate(180deg)' }} /> К приложениям
                </Link>
                {toolbar}
            </div>
            <Component redesigned />
        </main>
    );
}
