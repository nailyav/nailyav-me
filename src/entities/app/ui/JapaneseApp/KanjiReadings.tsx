import React from 'react';
import { Example } from './CardText';
import { IconButton } from './Controls';
import { Kanji, ReadingType, Word } from './model';
import styles from './JapaneseApp.module.scss';

const readingGroups: { type: ReadingType; label: string }[] = [
    { type: 'on', label: 'Onyomi' },
    { type: 'kun', label: 'Kunyomi' },
    { type: '', label: 'Тип чтения не указан' },
];

interface Props {
    kanji: Kanji;
    words: Word[];
    onFlip: () => void;
    openKanji?: (character: string) => void;
    deleteWord?: (word: Word) => void;
}

export function KanjiReadings({ kanji, words, onFlip, openKanji, deleteWord }: Props) {
    const matchingWords = words.filter(({ text }) => text.includes(kanji.character));

    return (
        <div className={styles.kanjiScroll} role="region" aria-label="Чтения и примеры" tabIndex={0} onClick={(event) => {
            if (event.target instanceof Element && event.target.closest('button')) return;
            if (window.getSelection()?.isCollapsed === false) return;
            onFlip();
        }}>
            <div className={styles.readings}>
                {readingGroups.map(({ type, label }) => {
                    const examples = matchingWords.filter((word) => Array.from(word.text).some(
                        (character, index) => character === kanji.character && (word.readings[index]?.type ?? '') === type
                    ));
                    const reading = type ? kanji[type] : undefined;
                    if (!reading && !examples.length) return null;
                    return (
                        <section key={type} className={!type ? styles.uncategorizedReading : undefined}>
                            <h3>{label}</h3>
                            {reading && <p className={styles.readingNote} lang="ja">{reading}</p>}
                            {examples.length > 0 && (
                                <ul className={styles.readingExamples}>
                                    {examples.map((word) => (
                                        <li key={word.id} className={styles.readingExample}>
                                            <Example word={word} openKanji={openKanji} />
                                            <span className={deleteWord ? styles.exampleActions : undefined}>
                                                <span>{word.translation}</span>
                                                {deleteWord && (
                                                    <IconButton icon="trash" label={`Удалить слово ${word.text}`}
                                                        onClick={() => deleteWord(word)} />
                                                )}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </section>
                    );
                })}
            </div>
            {!matchingWords.length && <p className={styles.readingNote}>У этого кандзи пока нет примеров.</p>}
        </div>
    );
}
