import React, { FormEvent, useState } from 'react';
import { EditDialog, IconButton } from './Controls';
import { isKanji, Kanji, mistakesId, useDeck, Word } from './model';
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
    const [wordId, setWordId] = useState<string>();
    const [error, setError] = useState('');
    const options = collections.filter(({ kind, id }) => kind === 'kanji' && id !== mistakesId('kanji'));
    const [selectedCollections, setSelectedCollections] = useState(() => options.filter(
        ({ cards }) => cards.some(({ id }) => id === kanji?.character)
    ).map(({ id }) => id));
    const linkedWords = kanji ? words.filter(({ text }) => text.includes(kanji.character)) : [];
    const selectedWord = linkedWords.find(({ id }) => id === wordId);

    function save() {
        const character = draft.character.trim();
        if (Array.from(character).length !== 1 || !isKanji(character)) {
            setError('Введите один кандзи.');
            return false;
        }
        if (!kanji && cards[character]) {
            setError('Этот кандзи уже есть в списке.');
            return false;
        }
        const card = {
            ...draft, character, translation: draft.translation.trim(),
            on: draft.on?.trim(), kun: draft.kun?.trim(),
        };
        saveKanji(card, selectedCollections);
        onSave(card);
        return true;
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        if (save()) onClose();
    }

    return (
        <EditDialog title={kanji ? `Редактировать ${kanji.character}` : 'Добавить кандзи'} onClose={onClose}>
            {selectedWord && kanji ? (
                <>
                    <div className={styles.row}>
                        <IconButton icon="back" label="К настройкам кандзи" onClick={() => setWordId(undefined)} />
                        <h3 lang="ja">{selectedWord.text}</h3>
                    </div>
                    <WordForm key={selectedWord.id} word={selectedWord} target={kanji.character} words={words} onSave={() => {
                        save();
                        setWordId(undefined);
                    }} />
                </>
            ) : (
                <>
                    <form className={styles.form} onSubmit={submit}>
                        <div className={styles.fields}>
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
                        {error && <p role="alert" className={styles.error}>{error}</p>}
                        <button type="submit" className={`${styles.primary} ${styles.saveWord}`}>Сохранить</button>
                    </form>
                    {kanji && (
                        <>
                            <h3>Слова на карточке</h3>
                            {linkedWords.length ? (
                                <ul className={styles.examples}>
                                    {linkedWords.map((word) => (
                                        <li className={styles.dialogHeading} key={word.id}>
                                            <span><strong lang="ja">{word.text}</strong> · {word.translation}</span>
                                            <IconButton icon="edit" label={`Редактировать ${word.text} (${word.kana})`} onClick={() => setWordId(word.id)} />
                                        </li>
                                    ))}
                                </ul>
                            ) : <p>У этого кандзи пока нет примеров.</p>}
                        </>
                    )}
                </>
            )}
        </EditDialog>
    );
}
