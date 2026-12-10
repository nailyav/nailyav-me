import React from 'react';
import { Link } from 'react-router-dom';
import { apps } from '../../entities/app/model/apps';
import { ArrowIcon } from '../../shared/ui/Icons';
import styles from './ToolCards.module.scss';

const cardContent = {
    'work-timer': {
        title: 'Рабочий таймер',
        description: 'Засекай время работы, ставь таймер на паузу и смотри итог сессии.',
    },
    japanese: {
        title: 'Японский язык',
        description: 'Учи слова и кандзи с карточками, собирай коллекции и проверяй себя в диктантах.',
    },
};

export function ToolCards({ compact = false, basePath = '/apps' }: { compact?: boolean; basePath?: string }) {
    const Heading = compact ? 'h3' : 'h2';
    return (
        <ul className={compact ? `${styles.cards} ${styles.compact}` : styles.cards}>
            {apps.map(({ id, title, description }) => {
                const content = cardContent[id as keyof typeof cardContent] ?? { title, description };
                return (
                    <li key={id}>
                        <Link to={`${basePath}/${id}`} className={styles.card} data-tool={id}>
                            <div className={styles.art} aria-hidden="true">
                                {id === 'work-timer' && <span className={styles.clock}><span>00:25</span></span>}
                                {id === 'japanese' && <span className={styles.flashcard} lang="ja">語</span>}
                            </div>
                            <div className={styles.info}>
                                <div>
                                    <Heading className={styles.title}>{content.title}</Heading>
                                    <p>{content.description}</p>
                                </div>
                                <span className={styles.arrow}><ArrowIcon /></span>
                            </div>
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}
