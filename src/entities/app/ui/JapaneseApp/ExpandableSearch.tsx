import React, { useEffect, useId, useRef, useState } from 'react';
import { IconButton } from './Controls';
import styles from './JapaneseApp.module.scss';

interface Props {
    label: string;
    placeholder: string;
    value: string;
    onChange: (value: string) => void;
}

export function ExpandableSearch({ label, placeholder, value, onChange }: Props) {
    const [open, setOpen] = useState(false);
    const inputId = useId();
    const input = useRef<HTMLInputElement>(null);
    const control = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (open) input.current?.focus({ preventScroll: true });
    }, [open]);

    useEffect(() => {
        if (!open || value.trim()) return;

        function closeOnOutsideClick(event: PointerEvent) {
            if (event.target instanceof Node && !control.current?.contains(event.target)) setOpen(false);
        }

        document.addEventListener('pointerdown', closeOnOutsideClick);
        return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
    }, [open, value]);

    return (
        <div ref={control} className={styles.searchControl}>
            <IconButton icon="search" label={open ? 'Скрыть поиск' : label}
                className={styles.searchToggle} aria-expanded={open} aria-controls={inputId}
                data-active={!!value.trim()} onClick={() => setOpen((previous) => !previous)} />
            <div id={inputId} className={styles.searchField} data-open={open} inert={!open}>
                <input ref={input} type="search" aria-label={label} placeholder={placeholder}
                    value={value} onChange={(event) => onChange(event.target.value)} />
                {value && (
                    <IconButton icon="close" label="Очистить поиск" className={styles.clearSearch} onClick={() => {
                        onChange('');
                        input.current?.focus({ preventScroll: true });
                    }} />
                )}
            </div>
        </div>
    );
}
