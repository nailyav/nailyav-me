import React from 'react';
import { parts, Part, Word } from './model';
import styles from './JapaneseApp.module.scss';

export const partLabels: Record<Part, string> = {
    noun: 'noun',
    verb: 'verb',
    adjective: 'adj.',
    adverb: 'adv.',
    particle: 'particle',
    pronoun: 'pron.',
    determiner: 'det.',
    conjunction: 'conj.',
    expression: 'expr.',
    other: parts.other,
};

const groups: Record<string, string> = { '1': 'I', '2': 'II', '3': 'III' };

export function PartBadge({ word }: { word: Word }) {
    const group = word.part === 'verb' ? groups[word.verbGroup] : undefined;
    const label = group ? `${partLabels[word.part]} ${group}` : partLabels[word.part];
    const description = group ? `${parts[word.part]}, group ${group}` : parts[word.part];

    return (
        <span className={styles.partBadge} data-part={word.part} title={description}>
            <span aria-hidden="true">{label}</span>
            <span className={styles.screenReaderOnly}>{description}</span>
        </span>
    );
}
