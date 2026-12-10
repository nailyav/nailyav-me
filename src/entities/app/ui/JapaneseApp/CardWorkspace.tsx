import React, { ReactNode, useId } from 'react';
import { IconButton } from './Controls';
import styles from './JapaneseApp.module.scss';

interface Props {
    card: ReactNode;
    children: ReactNode;
    hidden: boolean;
    listLabel: string;
    toolbarAction: ReactNode;
    redesigned?: boolean;
    onToggle: () => void;
}

export function CardWorkspace({ card, children, hidden, listLabel, toolbarAction, onToggle, redesigned = false }: Props) {
    const listId = useId();
    const toggleLabel = redesigned ? (hidden ? 'Показать список' : 'Скрыть список') : listLabel;

    return (
        <div className={styles.cardWorkspace} data-list-hidden={hidden}>
            <div className={styles.cardWorkspaceToolbar}>
                <div className={styles.cardWorkspaceToggleLane}>
                    <IconButton icon={hidden ? 'back' : 'next'} label={toggleLabel} aria-expanded={!hidden} aria-controls={listId}
                        className={styles.cardWorkspaceToggle} onClick={onToggle}>
                        {toggleLabel}
                    </IconButton>
                </div>
                <div className={styles.cardWorkspaceAction}>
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
