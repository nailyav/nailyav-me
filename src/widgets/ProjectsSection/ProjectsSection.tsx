import React from 'react';
import styles from './ProjectsSection.module.scss';
import { ProjectCard, projects } from 'entities';

export function ProjectsSection() {
    return (
        <section id="projects" aria-labelledby="projects-title">
            <h2 id="projects-title" className={styles.heading}>Проекты</h2>
            <ul className={styles.cards}>
                {projects.map((project) => <li key={project.id}><ProjectCard project={project} /></li>)}
            </ul>
        </section>
    );
}
