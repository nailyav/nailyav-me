import React, { ReactNode, useId } from 'react';
import { IconButton } from './Controls';
import styles from './JapaneseApp.module.scss';

interface Props {
    card: ReactNode;
    children: ReactNode;
    hidden: boolean;
    listLabel: string;
    toolbarAction: ReactNode;
    onToggle: () => void;
}

export function CardWorkspace({ card, children, hidden, listLabel, toolbarAction, onToggle }: Props) {
    const listId = useId();

    return (
        <div className={styles.cardWorkspace} data-list-hidden={hidden}>
            <div className={styles.cardWorkspaceToolbar}>
                <IconButton icon={hidden ? 'back' : 'next'} label={listLabel} aria-expanded={!hidden} aria-controls={listId}
                    className={styles.cardWorkspaceToggle} onClick={onToggle}>
                    {listLabel}
                </IconButton>
                <div className={styles.cardWorkspaceAction} inert={hidden} aria-hidden={hidden}>
                    {toolbarAction}
                </div>
            </div>
            {card}
            <aside className={styles.cardWorkspaceList} id={listId} inert={hidden} aria-hidden={hidden} aria-label="Список и фильтры">
                {children}
            </aside>
        </div>
    );
}
