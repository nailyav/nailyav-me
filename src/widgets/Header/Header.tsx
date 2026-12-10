import React, { useEffect, useState } from 'react';
import { HeaderNavLink } from 'shared';
import styles from './Header.module.scss';
import { useLocation, useMatch } from 'react-router-dom';

import { AccountMenu } from './AccountMenu';

const sectionIds = ['top', 'projects', 'mini-apps', 'contacts'];

export const Header: React.FC = () => {
    const [activeSection, setActiveSection] = useState('top');
    const location = useLocation();
    const inPortfolio = useMatch('/portfolio/*');

    const isHomePage = /^\/portfolio\/?$/i.test(location.pathname);

    useEffect(() => {
        if (!isHomePage) return;

        const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean) as HTMLElement[];

        if (!sections.length) return;

        const observer = new IntersectionObserver(
            (entries) => {
                const visibleEntries = entries.filter((entry) => entry.isIntersecting);

                if (!visibleEntries.length) return;

                const current = visibleEntries.sort(
                    (a, b) => Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top)
                )[0];

                if (current) {
                    setActiveSection(current.target.id);
                }
            },
            {
                threshold: 0.15,
                rootMargin: '-80px 0px -25% 0px',
            }
        );

        sections.forEach((section) => observer.observe(section));

        return () => {
            observer.disconnect();
        };
    }, [isHomePage]);

    return (
        <header className={styles.header}>
            {inPortfolio && (
                <nav className={styles.sections} aria-label="Навигация портфолио">
                    <HeaderNavLink name="Обо мне" to="/portfolio#about" isActive={activeSection === 'top'} />
                    <HeaderNavLink name="Проекты" to="/portfolio#projects" isActive={activeSection === 'projects'} />
                    <HeaderNavLink name="Мини приложения" to="/portfolio#mini-apps" isActive={activeSection === 'mini-apps'} />
                    <HeaderNavLink name="Контакты" to="/portfolio#contacts" isActive={activeSection === 'contacts'} />
                </nav>
            )}
            <AccountMenu />
        </header>
    );
};
