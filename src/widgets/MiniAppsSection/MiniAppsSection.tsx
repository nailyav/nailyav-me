import React from 'react';
import { ToolCards } from '../ToolCards/ToolCards';
import styles from './MiniAppsSection.module.scss';

export function MiniAppsSection() {
    return (
        <section id="mini-apps" aria-labelledby="portfolio-apps-title">
            <h2 id="portfolio-apps-title" className={styles.heading}>Мини-приложения</h2>
            <ToolCards compact basePath="/portfolio/apps" />
        </section>
    );
}
