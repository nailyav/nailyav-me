import React from 'react';
import { DismissibleDetails } from './Controls';
import styles from './JapaneseApp.module.scss';

interface Props<Value extends string> {
    label: string;
    hideLabel?: boolean;
    all: string;
    options: { id: Value; name: string }[];
    selected: Value[];
    onChange: (selected: Value[]) => void;
}

export function MultiFilter<Value extends string>({ label, hideLabel = false, all, options, selected, onChange }: Props<Value>) {
    const summary = options.filter(({ id }) => selected.includes(id)).map(({ name }) => name).join(', ') || all;

    return (
        <div className={styles.collectionField}>
            {!hideLabel && <span>{label}</span>}
            <DismissibleDetails className={`${styles.collectionPicker} ${styles.multiFilter}`}>
                <summary aria-label={`${label}: ${summary}`} title={summary}><span>{summary}</span></summary>
                <div className={styles.collectionOptions}>
                    <label className={styles.collectionOption}>
                        <input type="checkbox" checked={!selected.length} onChange={() => onChange([])} />
                        {all}
                    </label>
                    {options.map(({ id, name }) => (
                        <label key={id} className={styles.collectionOption}>
                            <input type="checkbox" checked={selected.includes(id)} onChange={(event) => onChange(
                                event.target.checked ? [...selected, id] : selected.filter((value) => value !== id)
                            )} />
                            {name}
                        </label>
                    ))}
                </div>
            </DismissibleDetails>
        </div>
    );
}
