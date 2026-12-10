import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { projects } from 'entities';
import { ArrowIcon } from '../../shared/ui/Icons';
import site from '../../shared/ui/SiteLayout/SiteLayout.module.scss';
import { NotFoundPage } from '../NotFoundPage/NotFoundPage';
import styles from './ProjectCardPage.module.scss';

export function ProjectCardPage() {
    const { id } = useParams();
    const project = projects.find((entry) => entry.id === id);

    if (!project) return <NotFoundPage backTo="/portfolio#projects" />;

    return (
        <main className={`${site.container} ${styles.page}`}>
            <Link to="/portfolio#projects" className={site.back}>
                <ArrowIcon style={{ transform: 'rotate(180deg)' }} /> К проектам
            </Link>
            <article className={styles.article}>
                <header className={styles.heading}>
                    <p>{project.company}</p>
                    <h1>{project.title}</h1>
                    <dl className={styles.meta}>
                        <div><dt>Роль</dt><dd>{project.position}</dd></div>
                        {project.dates && <div><dt>Период</dt><dd>{project.dates}</dd></div>}
                    </dl>
                </header>
                <div className={styles.content}>
                    <section className={styles.description} aria-labelledby="project-work">
                        <h2 id="project-work">О проекте</h2>
                        {(project.extendedDescription || project.description).trim().split(/\n\s*\n/).map((paragraph) => (
                            <p key={paragraph}>{paragraph}</p>
                        ))}
                    </section>
                    <section className={styles.stack} aria-labelledby="project-stack">
                        <h2 id="project-stack">Технологии</h2>
                        <ul>{project.stack.map((item) => <li key={item}>{item}</li>)}</ul>
                    </section>
                </div>
            </article>
        </main>
    );
}
