import React, { type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArrowIcon, getPositionColor } from 'shared';
import type { TProject } from 'entities/project/model/types';
import styles from './ProjectCard.module.scss';

export function ProjectCard({ project }: { project: TProject }) {
    return (
        <Link className={styles.card} to={`/portfolio/projects/${project.id}`}>
            <div className={styles.meta}>
                <span>{project.company}</span>
                <span className={styles.role} style={{ '--role-color': getPositionColor(project.position) } as CSSProperties}>
                    {project.position}
                </span>
            </div>
            <h3 className={styles.title}>{project.title}</h3>
            <p className={styles.description}>{project.description}</p>
            <div className={styles.bottom}>
                <span>{project.dates}</span>
                <span className={styles.arrow}><ArrowIcon /></span>
            </div>
        </Link>
    );
}
