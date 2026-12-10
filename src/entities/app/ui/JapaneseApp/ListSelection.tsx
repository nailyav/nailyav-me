import React, { useEffect, useRef, useState } from 'react';
import { IconButton } from './Controls';
import styles from './JapaneseApp.module.scss';

export function useListSelection(ids: string[]) {
    const [enabled, setEnabled] = useState(false);
    const [selected, setSelected] = useState<string[]>([]);
    const selectedIds = enabled ? ids.filter((id) => selected.includes(id)) : [];
    const allSelected = ids.length > 0 && selectedIds.length === ids.length;

    function toggle(id: string) {
        setSelected((previous) => previous.includes(id)
            ? previous.filter((entry) => entry !== id) : [...previous, id]);
    }

    return {
        selectedIds,
        allSelected,
        enabled,
        toggleMode: () => {
            setEnabled(!enabled);
            if (enabled) setSelected([]);
        },
        reset: () => {
            setEnabled(false);
            setSelected([]);
        },
        toggleAll: () => setSelected(allSelected ? [] : ids),
        toggle,
        rowProps: (id: string) => enabled ? {
            className: styles.selectableRow,
            'data-selected': selectedIds.includes(id),
            onClick: (event: React.MouseEvent<HTMLTableRowElement>) => {
                if (event.target instanceof Element && event.target.closest('button, input')) return;
                toggle(id);
            },
        } : {},
    };
}

export function ListCheckbox({ checked, mixed = false, label, onChange }: {
    checked: boolean;
    mixed?: boolean;
    label: string;
    onChange: () => void;
}) {
    const input = useRef<HTMLInputElement>(null);
    useEffect(() => {
        if (input.current) input.current.indeterminate = mixed;
    }, [mixed]);

    return <input ref={input} className={styles.listCheckbox} type="checkbox" checked={checked}
        aria-label={label} onChange={onChange} />;
}

export function ListSelectionToggle({ enabled, onToggle }: { enabled: boolean; onToggle: () => void }) {
    return <IconButton icon="selectMultiple" label="Мультивыбор" className={styles.listSelectionToggle}
        aria-pressed={enabled} onClick={onToggle} />;
}
