import React, { FormEvent, useState } from 'react';
import { CardKind, CardRef, Collection, compareKanjiTranslations, hasKanjiTranslation, mistakesId, parts, textbookCards, textbookCollections, textbookCopyId, useDeck } from './model';
import { EditDialog, IconButton } from './Controls';
import { ListCheckbox, ListSelectionToggle, useListSelection } from './ListSelection';
import styles from './JapaneseApp.module.scss';

export function Collections({ kind, review }: { kind: CardKind; review: (id: string) => void }) {
    const { words, kanji, collections, saveCollection, deleteCollection, importTextbookCollection } = useDeck();
    const [openedId, setOpenedId] = useState('');
    const [draft, setDraft] = useState<Collection>();
    const [nameDraft, setNameDraft] = useState<string>();
    const [query, setQuery] = useState('');
    const [pendingDeletionId, setPendingDeletionId] = useState('');
    const errorsId = mistakesId(kind);
    const errors = collections.find(({ id }) => id === errorsId) ?? { id: errorsId, name: 'Ошибки', kind, cards: [] };
    const visibleCollections = [errors, ...collections.filter((collection) => collection.kind === kind && collection.id !== errorsId)];
    const current = visibleCollections.find(({ id }) => id === openedId);
    const pendingDeletion = visibleCollections.find(({ id }) => id === pendingDeletionId);
    const addingCards = !!current;
    const personalIds = new Set(visibleCollections.map(({ id }) => id));
    const availableLessons = textbookCollections.filter((lesson) => lesson.kind === kind && !personalIds.has(textbookCopyId(lesson.id)));
    const preview = availableLessons.find(({ id }) => id === openedId);
    const displayed = current ?? preview;
    const displayedWords = preview ? textbookCards.words : words;
    const displayedKanji = preview ? textbookCards.kanji : kanji;
    const vocabulary = Object.values(words);
    const characters = Object.values(kanji);
    const selection = useListSelection(current?.cards.map(({ id }) => id) ?? []);
    const currentIds = new Set(current?.cards.map(({ id }) => id));
    const visibleCards = kind === 'kanji'
        ? [...(displayed?.cards ?? [])].sort((a, b) => compareKanjiTranslations(displayedKanji[a.id], displayedKanji[b.id]))
        : displayed?.cards ?? [];

    function canReview(collection: Collection) {
        return kind === 'kanji'
            ? collection.cards.some(({ id }) => hasKanjiTranslation(kanji[id]))
            : collection.cards.length > 0;
    }

    function openCollection(id: string) {
        setOpenedId(id);
        selection.reset();
        setDraft(undefined);
        setNameDraft(undefined);
    }

    function removeCards(ids: string[]) {
        if (!current) return;
        const removed = new Set(ids);
        saveCollection({ ...current, cards: current.cards.filter(({ id }) => !removed.has(id)) });
        selection.reset();
    }

    function startEditing(collection: Collection) {
        setQuery('');
        setDraft(collection);
    }

    function toggle(card: CardRef) {
        if (!draft) return;
        const matches = (entry: CardRef) => entry.id === card.id;
        setDraft({
            ...draft,
            cards: draft.cards.some(matches) ? draft.cards.filter((entry) => !matches(entry)) : [...draft.cards, card],
        });
    }

    function save(event: FormEvent) {
        event.preventDefault();
        if (!draft?.name.trim()) return;
        if (current) {
            const additions = draft.cards.filter(({ id }) => !currentIds.has(id));
            saveCollection({ ...current, cards: [...current.cards, ...additions] });
        } else {
            saveCollection({ ...draft, name: draft.name.trim() });
        }
        setDraft(undefined);
    }

    function choice(card: CardRef, text: string, translation: string) {
        if ((addingCards && currentIds.has(card.id)) || !`${text} ${translation}`.toLowerCase().includes(query.trim().toLowerCase())) return null;
        return (
            <label className={styles.check} key={card.id}>
                <input type="checkbox" checked={draft?.cards.some(({ id }) => id === card.id) ?? false}
                    onChange={() => toggle(card)} />
                <span lang="ja">{text}</span>
                <span>{translation}</span>
            </label>
        );
    }

    const choices = draft ? (kind === 'word'
        ? vocabulary.map((word) => choice({ kind, id: word.id }, word.text, word.translation))
        : characters.map((entry) => choice({ kind, id: entry.character }, entry.character, entry.translation))
    ).filter(Boolean) : [];

    return (
        <section className={`${styles.panel} ${styles.collectionPanel}`}>
            {current ? (
                <div className={styles.listHeading}>
                    <div className={`${styles.row} ${styles.collectionHeading}`}>
                        <IconButton icon="back" label="К списку коллекций" onClick={() => openCollection('')} />
                        {nameDraft !== undefined ? (
                            <form className={styles.collectionRename} onSubmit={(event) => {
                                event.preventDefault();
                                const name = nameDraft.trim();
                                if (!name) return;
                                if (name !== current.name) saveCollection({ ...current, name });
                                setNameDraft(undefined);
                            }} onKeyDown={(event) => {
                                if (event.key === 'Escape') setNameDraft(undefined);
                            }}>
                                <input autoFocus required aria-label="Название коллекции" value={nameDraft}
                                    onChange={(event) => setNameDraft(event.target.value)} />
                                <IconButton type="submit" icon="save" label="Сохранить название" disabled={!nameDraft.trim()} />
                                <IconButton icon="close" label="Отменить переименование" onClick={() => setNameDraft(undefined)} />
                            </form>
                        ) : (
                            <>
                                <h2>{current.name}</h2>
                                {current.id !== errorsId && (
                                    <IconButton icon="edit" label={`Переименовать коллекцию «${current.name}»`}
                                        className={styles.collectionEdit} onClick={() => setNameDraft(current.name)} />
                                )}
                                {current.id !== errorsId && (
                                    <IconButton icon="trash" label={`Удалить коллекцию «${current.name}»`}
                                        className={styles.collectionEdit} onClick={() => setPendingDeletionId(current.id)} />
                                )}
                            </>
                        )}
                    </div>
                    <div className={styles.collectionToolbar}>
                        <ListSelectionToggle enabled={selection.enabled} onToggle={selection.toggleMode} />
                        <IconButton icon="add" label={kind === 'word' ? 'Добавить слова' : 'Добавить кандзи'}
                            className={styles.primary} onClick={() => startEditing({ ...current, cards: [] })} />
                        <button type="button" disabled={!canReview(current)} onClick={() => review(current.id)}>Начать диктант</button>
                    </div>
                </div>
            ) : preview ? (
                <div className={styles.listHeading}>
                    <div className={`${styles.row} ${styles.collectionHeading}`}>
                        <IconButton icon="back" label="К списку коллекций" onClick={() => openCollection('')} />
                        <h2>{preview.name}</h2>
                    </div>
                    <button type="button" className={styles.primary} onClick={() => {
                        importTextbookCollection(preview.id);
                        openCollection(textbookCopyId(preview.id));
                    }}>+ Добавить</button>
                </div>
            ) : (
                <div className={styles.listHeading}>
                    <h2>Коллекции</h2>
                    <IconButton icon="add" label="Создать коллекцию" className={styles.primary}
                        onClick={() => startEditing({ id: crypto.randomUUID(), name: '', kind, cards: [] })} />
                </div>
            )}
            {draft && (
                <form className={styles.form} onSubmit={save}>
                    {!addingCards && (
                        <label>Название
                            <input required value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
                        </label>
                    )}
                    <label>Поиск карточек
                        <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
                    </label>
                    <div className={styles.choices}>
                        {choices.length ? choices : <p>Подходящих карточек нет.</p>}
                    </div>
                    <div className={styles.row}>
                        <span>Выбрано: {draft.cards.length}</span>
                        <IconButton icon="close" label="Отмена" onClick={() => setDraft(undefined)} />
                        <button type="submit" className={styles.primary} disabled={addingCards && !draft.cards.length}>
                            {addingCards ? 'Добавить в коллекцию' : 'Сохранить'}
                        </button>
                    </div>
                </form>
            )}
            {current && selection.selectedIds.length > 0 && (
                <div className={styles.row}>
                    <button type="button" className={styles.bulkRemove}
                        onClick={() => removeCards(selection.selectedIds)}>
                        Убрать выбранные ({selection.selectedIds.length})
                    </button>
                </div>
            )}
            <div key={displayed?.id ?? 'collection-list'} className={styles.cardWorkspaceTable} role="region"
                aria-label={displayed ? 'Карточки коллекции' : 'Список коллекций'} tabIndex={0}>
                {displayed ? (
                    displayed.cards.length ? (
                        <table>
                            <thead>
                                <tr>
                                    {current && selection.enabled && (
                                        <th scope="col" className={styles.selectionCell}>
                                            <ListCheckbox label="Выбрать все карточки коллекции" checked={selection.allSelected}
                                                mixed={!selection.allSelected && selection.selectedIds.length > 0} onChange={selection.toggleAll} />
                                        </th>
                                    )}
                                    <th scope="col">{kind === 'word' ? 'Слово' : 'Кандзи'}</th>
                                    {preview && <th scope="col">Чтение</th>}
                                    <th scope="col">Перевод</th>
                                    {kind === 'word' && <th scope="col">Part of speech</th>}
                                    {current && <th scope="col"><span className={styles.screenReaderOnly}>Действия</span></th>}
                                </tr>
                            </thead>
                            <tbody>
                                {visibleCards.map(({ id }) => {
                                    const word = kind === 'word' ? displayedWords[id] : undefined;
                                    const character = kind === 'kanji' ? displayedKanji[id] : undefined;
                                    const text = word?.text ?? character?.character;
                                    if (!text) return null;
                                    return (
                                        <tr key={id} {...(current ? selection.rowProps(id) : {})}>
                                            {current && selection.enabled && (
                                                <td className={styles.selectionCell}>
                                                    <ListCheckbox label={`Выбрать ${text}`} checked={selection.selectedIds.includes(id)}
                                                        onChange={() => selection.toggle(id)} />
                                                </td>
                                            )}
                                            <td lang="ja" title={word?.kana}>{text}</td>
                                            {preview && (
                                                <td lang="ja">{word?.kana || [character?.on, character?.kun].filter(Boolean).join(' · ') || '—'}</td>
                                            )}
                                            <td>{word?.translation || character?.translation || '—'}</td>
                                            {word && <td>{parts[word.part]}{word.verbGroup && ` · group ${word.verbGroup}`}</td>}
                                            {current && (
                                                <td className={styles.wordActions}>
                                                    <IconButton icon="trash" label={`Убрать ${text} из коллекции`} onClick={() => removeCards([id])} />
                                                </td>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    ) : <p>В коллекции пока нет карточек.</p>
                ) : (
                    <div>
                        {visibleCollections.map((entry) => (
                            <div className={styles.collection} key={entry.id}>
                                <button type="button" className={styles.collectionLink} onClick={() => openCollection(entry.id)}>
                                    <strong>{entry.name}</strong>
                                    <span className={styles.meta}>Карточек: {entry.cards.length}</span>
                                </button>
                                <div className={`${styles.row} ${styles.collectionActions}`}>
                                    <button type="button" aria-label={`Начать диктант по коллекции «${entry.name}»`}
                                        disabled={!canReview(entry)} onClick={() => review(entry.id)}>
                                        Начать диктант
                                    </button>
                                    {entry.id !== errorsId && (
                                        <IconButton icon="trash" label={`Удалить коллекцию «${entry.name}»`}
                                            className={styles.collectionEdit} onClick={() => setPendingDeletionId(entry.id)} />
                                    )}
                                </div>
                            </div>
                        ))}
                        {availableLessons.length > 0 && (
                            <section className={styles.textbookCatalog} aria-labelledby="textbook-collections">
                                <h3 id="textbook-collections">Коллекции из учебников</h3>
                                {availableLessons.map((lesson) => (
                                    <div className={styles.collection} key={lesson.id}>
                                        <button type="button" className={styles.collectionLink} onClick={() => openCollection(lesson.id)}>
                                            <strong>{lesson.name}</strong>
                                            <span className={styles.meta}>Карточек: {lesson.cards.length}</span>
                                        </button>
                                        <button type="button" className={styles.textbookImport}
                                            aria-label={`Добавить коллекцию «${lesson.name}»`}
                                            onClick={() => importTextbookCollection(lesson.id)}>
                                            + Добавить
                                        </button>
                                    </div>
                                ))}
                            </section>
                        )}
                    </div>
                )}
            </div>
            {pendingDeletion && (
                <EditDialog title={`Удалить коллекцию «${pendingDeletion.name}»?`} onClose={() => setPendingDeletionId('')}>
                    <p>{kind === 'word'
                        ? 'Слова из коллекции останутся в списке «Все слова».'
                        : 'Карточки из коллекции останутся в списке «Все кандзи».'}</p>
                    <div className={styles.deleteActions}>
                        <button type="button" autoFocus onClick={() => setPendingDeletionId('')}>Отмена</button>
                        <button type="button" className={styles.deleteConfirm} onClick={() => {
                            deleteCollection(pendingDeletion.id);
                            if (pendingDeletion.id === openedId) openCollection('');
                            setPendingDeletionId('');
                        }}>Удалить</button>
                    </div>
                </EditDialog>
            )}
        </section>
    );
}
