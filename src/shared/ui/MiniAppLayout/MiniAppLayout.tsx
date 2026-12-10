import React, { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowIcon } from '../Icons';
import { FloatingFlowers } from '../FloatingFlowers';
import styles from './MiniAppLayout.module.scss';

interface Props {
    backTo: string;
    backLabel: string;
    toolbar?: ReactNode;
    compact?: boolean;
    children: ReactNode;
}

export function MiniAppLayout({ backTo, backLabel, toolbar, compact, children }: Props) {
    return (
        <main className={compact ? `${styles.body} ${styles.compact}` : styles.body}>
            <FloatingFlowers variant="soft" />
            <div className={styles.toolbar}>
                <Link to={backTo} className={styles.back}>
                    <ArrowIcon style={{ transform: 'rotate(180deg)' }} />
                    <span className={styles.backText}>{backLabel}</span>
                </Link>
                {toolbar}
            </div>
            {children}
        </main>
    );
}
