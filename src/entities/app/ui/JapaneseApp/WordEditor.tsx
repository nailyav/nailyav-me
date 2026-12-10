import React, { FormEvent, useState } from 'react';
import { isKanji, mistakesId, parts, Part, ReadingType, useDeck, Word, WordUpdate } from './model';
import { compoundReadingMarker, toHiragana } from './characters';
import { DismissibleDetails, EditDialog } from './Controls';
import styles from './JapaneseApp.module.scss';

const readingTypes: { value: ReadingType; label: string }[] = [
    { value: 'on', label: 'Онное' },
    { value: 'kun', label: 'Кунное' },
    { value: '', label: 'Не указано' },
];

type Props = {
    word?: Word;
    target?: string;
    words: Word[];
    onSave: (word: Word) => void;
    onClose: () => void;
};

export function WordEditor({ onClose, ...props }: Props) {
    const { word, target } = props;
    const title = word ? 'Редактировать слово' : target ? `Добавить слово к ${target}` : 'Добавить слово';
    return (
        <EditDialog title={title} onClose={onClose}>
            <WordForm {...props} />
        </EditDialog>
    );
}

type WordFormProps = Omit<Props, 'onClose' | 'onSave'> & (
    { onSave: (word: Word) => void; staging?: never } |
    { onSave?: never; staging: { targets?: WordUpdate['targets']; requireTargetReading: boolean; save: (update: WordUpdate) => void } }
);

export function WordForm({ word, target, words, onSave, staging }: WordFormProps) {
    const collections = useDeck((state) => state.collections);
    const saveWord = useDeck((state) => state.saveWord);
    const [editedCollectionIds, setEditedCollectionIds] = useState(() => staging?.targets?.map(({ id }) => id));
    const [creatingCollection, setCreatingCollection] = useState(false);
    const [collectionName, setCollectionName] = useState('');
    const wordCollections = collections.filter(({ kind, id }) => kind === 'word' && id !== mistakesId('word'));
    for (const pending of staging?.targets ?? []) {
        if (!wordCollections.some(({ id }) => id === pending.id)) {
            wordCollections.push({ ...pending, kind: 'word', cards: [] });
        }
    }
    const [draft, setDraft] = useState<Omit<Word, 'id'>>(word ?? {
        text: '', kana: '', translation: '', part: 'noun', verbGroup: '', lesson: '', readings: {},
    });
    const [wordId, setWordId] = useState(word?.id);
    const selectedIds = editedCollectionIds ?? wordCollections.filter(({ cards }) =>
        cards.some(({ id }) => id === wordId)
    ).map(({ id }) => id);
    const selectedCollections = wordCollections.filter(({ id }) => selectedIds.includes(id));
    const collectionSummary = [
        ...selectedCollections.map(({ name }) => name),
        ...(creatingCollection ? [collectionName.trim() || 'Новая коллекция'] : []),
    ].join(', ') || 'Нет';
    const [error, setError] = useState('');
    const characters = Array.from(draft.text.trim());
    const requireTargetReading = staging?.requireTargetReading ?? !word;

    function update<K extends keyof typeof draft>(key: K, value: (typeof draft)[K]) {
        setDraft((current) => ({ ...current, [key]: value }));
        setError('');
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        const text = draft.text.trim();
        const translation = draft.translation.trim();
        const positions = characters.flatMap((character, index) => isKanji(character) ? [index] : []);
        const readings: Word['readings'] = {};

        if (!text || (target && !characters.includes(target))) {
            setError(target ? `В слове должен быть кандзи ${target}.` : 'Введите слово.');
            return;
        }
        if (!translation) {
            setError('Укажите перевод слова.');
            return;
        }
        for (const index of positions) {
            const reading = draft.readings[index]?.reading.trim();
            const type = draft.readings[index]?.type ?? '';
            if (!reading || (requireTargetReading && characters[index] === target && !type)) {
                setError('Заполните чтение каждого кандзи и выберите онное или кунное чтение для кандзи карточки.');
                return;
            }
            readings[index] = { reading, type };
        }
        const previous = words.find(({ id }) => id === wordId);
        const sameReading = previous?.text === text && positions.every((index) => previous.readings[index]?.reading === readings[index].reading);
        const kana = sameReading ? previous.kana : toHiragana(characters.map((character, index) => {
            const reading = readings[index]?.reading;
            if (!reading) return character;
            if (reading.endsWith(compoundReadingMarker) && readings[index - 1]?.reading === reading) return '';
            return reading.replace(compoundReadingMarker, '');
        }).join(''));

        if (words.some((entry) => entry.id !== wordId && entry.text === text && entry.kana === kana)) {
            setError('Такое слово с этим чтением уже есть в списке слов.');
            return;
        }
        const name = collectionName.trim();
        if (creatingCollection && !name) {
            setError('Введите название коллекции.');
            return;
        }
        const collectionTargets = selectedCollections.map(({ id, name }) => ({ id, name }));
        if (creatingCollection) collectionTargets.push({ id: crypto.randomUUID(), name });
        const savedWord = {
            ...draft, id: wordId ?? crypto.randomUUID(), text, kana, translation, readings,
            verbGroup: draft.part === 'verb' ? draft.verbGroup : '',
        };
        const targets = editedCollectionIds || creatingCollection ? collectionTargets : undefined;
        if (staging) {
            staging.save({ word: savedWord, targets });
        } else {
            saveWord(savedWord, targets);
            onSave(savedWord);
        }
    }

    return (
        <form className={styles.form} onSubmit={submit}>
            {!staging && !word && target && (
                <label>Из словаря
                    <select value="" onChange={(event) => {
                        const existing = words.find((entry) => entry.id === event.target.value);
                        if (existing) {
                            setDraft(existing);
                            setWordId(existing.id);
                            setEditedCollectionIds(undefined);
                            setCreatingCollection(false);
                            setCollectionName('');
                            setError('');
                        }
                    }}>
                        <option value="">Введите новое слово или выберите существующее</option>
                        {words.filter((entry) => entry.text.includes(target)).map((entry) => (
                            <option key={entry.id} value={entry.id}>{entry.text} · {entry.kana}</option>
                        ))}
                    </select>
                </label>
            )}
            <div className={styles.fields}>
                <label>Слово
                    <input lang="ja" autoFocus={!!staging} required value={draft.text} onChange={(event) => {
                        setDraft({ ...draft, text: event.target.value, readings: {} });
                        setError('');
                    }} />
                </label>
                <label>Перевод
                    <input required value={draft.translation} onChange={(event) => update('translation', event.target.value)} />
                </label>
                <label>Part of speech
                    <select value={draft.part} onChange={(event) => update('part', event.target.value as Part)}>
                        {Object.entries(parts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                    </select>
                </label>
                {draft.part === 'verb' && (
                    <label>Verb group
                        <select required value={draft.verbGroup} onChange={(event) => update('verbGroup', event.target.value)}>
                            <option value="">Choose a group</option>
                            <option value="1">1 · Godan</option>
                            <option value="2">2 · Ichidan</option>
                            <option value="3">3 · Irregular</option>
                        </select>
                    </label>
                )}
                <div className={styles.collectionField}>
                    <span>Коллекции</span>
                    <DismissibleDetails className={styles.collectionPicker}>
                        <summary aria-label={`Коллекции: ${collectionSummary}`} title={collectionSummary}>
                            <span>{collectionSummary}</span>
                        </summary>
                        <div className={styles.collectionOptions}>
                            <label className={styles.collectionOption}>
                                <input type="checkbox" checked={!selectedIds.length && !creatingCollection} onChange={() => {
                                    setEditedCollectionIds([]);
                                    setCreatingCollection(false);
                                    setError('');
                                }} />
                                Нет
                            </label>
                            {wordCollections.map(({ id, name }) => (
                                <label className={styles.collectionOption} key={id}>
                                    <input type="checkbox" checked={selectedIds.includes(id)} onChange={(event) => {
                                        setEditedCollectionIds(event.target.checked
                                            ? [...selectedIds, id]
                                            : selectedIds.filter((selected) => selected !== id));
                                        setError('');
                                    }} />
                                    {name}
                                </label>
                            ))}
                            <label className={styles.collectionOption}>
                                <input type="checkbox" checked={creatingCollection} onChange={(event) => {
                                    setCreatingCollection(event.target.checked);
                                    setError('');
                                }} />
                                Новая коллекция
                            </label>
                        </div>
                    </DismissibleDetails>
                </div>
                {creatingCollection && (
                    <label>Название коллекции
                        <input required value={collectionName} onChange={(event) => {
                            setCollectionName(event.target.value);
                            setError('');
                        }} />
                    </label>
                )}
            </div>
            {characters.map((character, index) => {
                if (!isKanji(character)) return null;
                const current = draft.readings[index] ?? { reading: '', type: '' };
                const typeRequired = requireTargetReading && character === target;
                return (
                    <div className={styles.fields} key={index}>
                        <label>Чтение {character} · знак {index + 1}
                            <input lang="ja" required value={current.reading} onChange={(event) =>
                                update('readings', { ...draft.readings, [index]: { ...current, reading: event.target.value } })
                            } />
                        </label>
                        <div className={styles.readingField}>
                            <span>Тип чтения</span>
                            <div className={`${styles.segments} ${styles.readingSegments}`} role="group"
                                aria-label={`Тип чтения ${character} · знак ${index + 1}`}>
                                {readingTypes.filter(({ value }) => value || !typeRequired).map(({ value, label }) => (
                                    <button key={value} type="button" aria-pressed={current.type === value}
                                        onClick={() => update('readings', { ...draft.readings, [index]: { ...current, type: value } })}>
                                        {label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                );
            })}
            {error && <p role="alert" className={styles.error}>{error}</p>}
            <button type="submit" className={`${styles.primary} ${styles.saveWord}`}>
                {staging ? (word ? 'Сохранить пример' : 'Добавить пример') : 'Сохранить'}
            </button>
        </form>
    );
}
