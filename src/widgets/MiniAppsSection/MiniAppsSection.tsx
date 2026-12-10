import React from 'react';
import classNames from 'classnames';
import styles from './MiniAppsSection.module.scss';
import { AppCard, apps } from 'entities';

interface MiniAppsSectionProps {
    appBasePath?: string;
    embedded?: boolean;
}

export const MiniAppsSection: React.FC<MiniAppsSectionProps> = ({ appBasePath = '/portfolio/apps', embedded = false }) => {
    return (
        <section id="mini-apps" className={classNames(styles.section, { [styles.embedded]: embedded })}>
            <h1>Мини приложения 💩</h1>
            <div className={styles.container}>
                {apps.map((app) => (
                    <AppCard key={app.id} app={app} to={`${appBasePath}/${app.id}`} />
                ))}
            </div>
        </section>
    );
};
