import React, { ButtonHTMLAttributes, ReactNode, useEffect, useId, useRef } from 'react';
import styles from './JapaneseApp.module.scss';

const paths = {
    selectMultiple: 'M4 8v12h12',
    search: 'M21 21l-4.5-4.5M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
    add: 'M12 5v14M5 12h14',
    edit: 'm15 5 4 4M4 20l4.5-1 11-11a2.8 2.8 0 0 0-4-4l-11 11L4 20Z',
    flip: 'M20 7h-6m6 0-3-3m3 3-3 3M4 17h6m-6 0 3-3m-3 3 3 3M4 11a8 8 0 0 1 13-6m3 8a8 8 0 0 1-13 6',
    trash: 'M3 6h18M8 6V3h8v3m3 0-1 14H6L5 6m5 4v6m4-6v6',
    close: 'm6 6 12 12M18 6 6 18',
    save: 'm5 12 4 4L19 6',
    back: 'M20 12H4m7-7-7 7 7 7',
    settings: 'M10 3h4l.5 2.3 1.7 1 2.3-.7 2 3.4-1.7 1.6v2.8l1.7 1.6-2 3.4-2.3-.7-1.7 1L14 21h-4l-.5-2.3-1.7-1-2.3.7-2-3.4 1.7-1.6v-2.8L3.5 9l2-3.4 2.3.7 1.7-1L10 3Zm5 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    swap: 'M4 8h16m-4-4 4 4-4 4m4 4H4m4-4-4 4 4 4',
    next: 'M4 12h16m-7-7 7 7-7 7',
    play: 'm8 5 12 7-12 7V5Z',
};

type IconProps = ButtonHTMLAttributes<HTMLButtonElement> & { icon: keyof typeof paths; label: string };

export function IconButton({ icon, label, className, children, type = 'button', ...props }: IconProps) {
    return (
        <button {...props} type={type} title={label} aria-label={label} className={[styles.iconButton, className].filter(Boolean).join(' ')}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"
                strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={paths[icon]} className={icon === 'selectMultiple' ? styles.selectionIconBack : undefined} />
                {icon === 'selectMultiple' && (
                    <>
                        <rect className={styles.selectionIconFront} x="8" y="4" width="12" height="12" rx="1.5" />
                        <path className={styles.selectionIconCheck} d="m11 10 2 2 4-4" />
                    </>
                )}
            </svg>
            {children}
        </button>
    );
}

export function EditDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
    const dialog = useRef<HTMLDialogElement>(null);
    const titleId = useId();
    useEffect(() => {
        const element = dialog.current;
        element?.showModal();
        return () => element?.close();
    }, []);

    return (
        <dialog ref={dialog} className={styles.dialog} aria-labelledby={titleId} onCancel={(event) => {
            event.preventDefault();
            onClose();
        }}>
            <div className={styles.form}>
                <div className={styles.dialogHeading}>
                    <h2 id={titleId}>{title}</h2>
                    <IconButton icon="close" label="Закрыть" onClick={onClose} />
                </div>
                {children}
            </div>
        </dialog>
    );
}

export function DismissibleDetails({ className, children }: { className: string; children: ReactNode }) {
    const details = useRef<HTMLDetailsElement>(null);

    useEffect(() => {
        function dismiss(event: PointerEvent) {
            const picker = details.current;
            if (picker?.open && event.target instanceof Node && !picker.contains(event.target)) {
                picker.open = false;
            }
        }

        document.addEventListener('pointerdown', dismiss);
        return () => document.removeEventListener('pointerdown', dismiss);
    }, []);

    return (
        <details ref={details} className={className} onKeyDown={(event) => {
            const picker = event.currentTarget;
            if (event.key !== 'Escape' || !picker.open) return;

            event.preventDefault();
            event.stopPropagation();
            picker.open = false;
            picker.querySelector('summary')?.focus();
        }}>
            {children}
        </details>
    );
}
