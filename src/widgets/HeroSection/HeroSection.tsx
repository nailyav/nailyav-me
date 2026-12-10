import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowIcon } from '../../shared/ui/Icons';
import site from '../../shared/ui/SiteLayout/SiteLayout.module.scss';
import styles from './HeroSection.module.scss';

const skills = ['JavaScript', 'TypeScript', 'React', 'Zustand', 'Redux', 'Axios', 'Docker', 'Git', 'Python', 'Linux'];

export function HeroSection() {
    return (
        <section id="about" className={styles.hero} aria-labelledby="top">
            <div className={styles.intro}>
                <p className={styles.role}>Frontend-разработчик</p>
                <h1 id="top">Обо мне</h1>
                <p className={styles.summary}>
                    Разрабатываю веб-интерфейсы и библиотеки компонентов. Больше трёх лет опыта, в том числе в корпоративных проектах.
                    Работаю с проектом от дизайна до запуска.
                </p>
                <div className={styles.actions}>
                    <Link to="#projects" className={`${site.button} ${site.primary}`}>К проектам <ArrowIcon /></Link>
                    <a href="/Nailya_Frontend_Resume.pdf" download className={site.button}>Скачать резюме</a>
                </div>
            </div>
            <section className={styles.stack} aria-labelledby="stack-title">
                <div className={styles.stackContent}>
                    <h2 id="stack-title">Стек</h2>
                    <ul>
                        {skills.map((skill) => <li key={skill}>{skill}</li>)}
                    </ul>
                </div>
            </section>
        </section>
    );
}
