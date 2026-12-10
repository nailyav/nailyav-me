import React, { FormEvent, useState } from 'react';
import { EditDialog, IconButton } from './Controls';
import { isKanji, Kanji, mistakesId, useDeck, Word, WordUpdate } from './model';
import { MultiFilter } from './MultiFilter';
import { WordForm } from './WordEditor';
import styles from './JapaneseApp.module.scss';

type Props = {
    kanji?: Kanji;
    words: Word[];
    onSave: (card: Kanji) => void;
    onClose: () => void;
};

export function KanjiEditor({ kanji, words, onSave, onClose }: Props) {
    const { kanji: cards, collections, saveKanji } = useDeck();
    const [draft, setDraft] = useState<Kanji>(kanji ?? { character: '', translation: '', on: '', kun: '' });
    const [wordEdit, setWordEdit] = useState<{ id?: string }>();
    const [examples, setExamples] = useState<WordUpdate[]>([]);
    const [error, setError] = useState('');
    const options = collections.filter(({ kind, id }) => kind === 'kanji' && id !== mistakesId('kanji'));
    const [selectedCollections, setSelectedCollections] = useState(() => options.filter(
        ({ cards }) => cards.some(({ id }) => id === kanji?.character)
    ).map(({ id }) => id));
    const character = draft.character.trim();
    const savedWords = new Map(words.map((word) => [word.id, word]));
    const stagedWords = new Map(examples.map((entry) => [entry.word.id, entry]));
    const dictionary = new Map(savedWords);
    for (const [id, { word }] of stagedWords) dictionary.set(id, word);
    const linkedWords = [...dictionary.values()].filter((word) =>
        stagedWords.has(word.id) || (character && word.text.includes(character))
    );
    const selectedWord = wordEdit?.id ? dictionary.get(wordEdit.id) : undefined;

    function validCharacter() {
        if (Array.from(character).length !== 1 || !isKanji(character)) {
            setError('Введите один кандзи.');
            return false;
        }
        if (!kanji && cards[character]) {
            setError('Этот кандзи уже есть в списке.');
            return false;
        }
        return true;
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        if (!validCharacter()) return;
        if (examples.some(({ word }) => !word.text.includes(character))) {
            setError('Уберите или исправьте примеры, в которых нет этого кандзи.');
            return;
        }
        if (examples.some(({ word }) => [...dictionary.values()].some(
            (entry) => entry.id !== word.id && entry.text === word.text && entry.kana === word.kana
        ))) {
            setError('В словаре уже есть слово с таким написанием и чтением.');
            return;
        }

        const card = {
            ...draft, character, translation: draft.translation.trim(),
            on: draft.on?.trim(), kun: draft.kun?.trim(),
        };
        saveKanji(card, selectedCollections, examples);
        onSave(card);
        onClose();
    }

    function editExample(id?: string) {
        if (!validCharacter()) return;
        setError('');
        setWordEdit({ id });
    }

    return (
        <EditDialog title={kanji ? `Редактировать ${kanji.character}` : 'Добавить кандзи'} onClose={onClose}>
            {wordEdit ? (
                <>
                    <div className={styles.row}>
                        <IconButton icon="back" label="К настройкам кандзи" onClick={() => setWordEdit(undefined)} />
                        <h3>{selectedWord ? 'Редактировать пример' : 'Добавить слово-пример'}</h3>
                    </div>
                    <WordForm word={selectedWord} target={character} words={[...dictionary.values()]} staging={{
                        targets: selectedWord && stagedWords.get(selectedWord.id)?.targets,
                        requireTargetReading: !selectedWord || !savedWords.has(selectedWord.id),
                        save: (update) => {
                            setExamples((current) => [...current.filter(({ word }) => word.id !== update.word.id), update]);
                            setWordEdit(undefined);
                        },
                    }} />
                </>
            ) : (
                <form className={styles.form} onSubmit={submit}>
                    <div className={`${styles.fields} ${styles.kanjiFields}`}>
                        {!kanji && (
                            <label>Кандзи
                                <input lang="ja" placeholder="病" autoFocus required value={draft.character} onChange={(event) => {
                                    setDraft({ ...draft, character: event.target.value });
                                    setError('');
                                }} />
                            </label>
                        )}
                        <label>Перевод
                            <input value={draft.translation} onChange={(event) => setDraft({ ...draft, translation: event.target.value })} />
                        </label>
                    </div>
                    <div className={`${styles.fields} ${styles.kanjiFields}`}>
                        <label>Онное чтение
                            <input lang="ja" value={draft.on ?? ''} onChange={(event) => setDraft({ ...draft, on: event.target.value })} />
                        </label>
                        <label>Кунное чтение
                            <input lang="ja" value={draft.kun ?? ''} onChange={(event) => setDraft({ ...draft, kun: event.target.value })} />
                        </label>
                    </div>
                    {!!options.length && (
                        <MultiFilter label="Коллекции" all="Нет" options={options}
                            selected={selectedCollections} onChange={setSelectedCollections} />
                    )}
                    <div className={styles.kanjiExamples}>
                        <div className={styles.dialogHeading}>
                            <h3>Слова-примеры</h3>
                            <button type="button" onClick={() => editExample()}>Добавить слово-пример</button>
                        </div>
                        {linkedWords.length > 0 && (
                            <ul className={styles.examples}>
                                {linkedWords.map((word) => (
                                    <li className={styles.dialogHeading} key={word.id}>
                                        <span><strong lang="ja">{word.text}</strong> · {word.translation}</span>
                                        <div className={styles.collectionTitleActions}>
                                            <IconButton icon="edit" label={`Редактировать ${word.text} (${word.kana})`}
                                                className={styles.collectionEdit} onClick={() => editExample(word.id)} />
                                            {stagedWords.has(word.id) && (
                                                <IconButton icon="trash"
                                                    label={savedWords.has(word.id) ? `Отменить изменения слова ${word.text}` : `Убрать пример ${word.text}`}
                                                    className={styles.collectionEdit} onClick={() => {
                                                        setExamples((current) => current.filter((entry) => entry.word.id !== word.id));
                                                        setError('');
                                                    }} />
                                            )}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                        {examples.length > 0 && <p className={styles.meta}>Примеры сохранятся вместе с карточкой.</p>}
                    </div>
                    {error && <p role="alert" className={styles.error}>{error}</p>}
                    <button type="submit" className={`${styles.primary} ${styles.saveWord}`}>Сохранить</button>
                </form>
            )}
        </EditDialog>
    );
}
