import React from 'react';
import { Link } from 'react-router-dom';
import { ContactsSection, HeroSection, MiniAppsSection, ProjectsSection } from 'widgets';
import site from '../../shared/ui/SiteLayout/SiteLayout.module.scss';
import styles from './HomePage.module.scss';

export function HomePage() {
    return (
        <main className={`${site.container} ${styles.page}`}>
            <nav className={styles.sections} aria-label="Разделы портфолио">
                <Link to="#about">Обо мне</Link>
                <Link to="#projects">Проекты</Link>
                <Link to="#mini-apps">Приложения</Link>
                <Link to="#contacts">Контакты</Link>
            </nav>
            <HeroSection />
            <ProjectsSection />
            <MiniAppsSection />
            <ContactsSection />
        </main>
    );
}
