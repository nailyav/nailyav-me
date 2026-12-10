import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowIcon } from '../../../../shared/ui/Icons';
import site from '../../../../shared/ui/SiteLayout/SiteLayout.module.scss';
import { KanjiReading, WordReading } from './CardText';
import { CardWorkspace } from './CardWorkspace';
import { matchesKanjiSearch, matchesWordSearch } from './characters';
import { Collections } from './Collections';
import { EditDialog, IconButton } from './Controls';
import { ExpandableSearch } from './ExpandableSearch';
import { KanjiEditor } from './KanjiEditor';
import { KanjiReadings } from './KanjiReadings';
import { ListCheckbox, ListSelectionToggle, useListSelection } from './ListSelection';
import { CardKind, collectionCardIds, compareKanjiTranslations, hasKanjiTranslation, Part, parts, useDeck, Word } from './model';
import { MultiFilter } from './MultiFilter';
import { PartBadge, partLabels } from './PartBadge';
import { Quiz, QuizFilters } from './Quiz';
import { WordEditor } from './WordEditor';
import styles from './JapaneseApp.module.scss';

const tabs = { cards: 'Карточки', collections: 'Коллекции' };
type Tab = keyof typeof tabs;
const wordFilters: (Part | '')[] = ['', ...(Object.keys(parts) as Part[])];
export function JapaneseApp({ redesigned = false }: { redesigned?: boolean }) {
    const [searchParams, setSearchParams] = useSearchParams();
    const deck = searchParams.get('deck');
    const linkedCharacter = searchParams.get('character');
    const kind = deck === 'words' ? 'word' : deck === 'kanji' ? 'kanji' : undefined;
    const { kanji, words, collections, ensureKanji, deleteKanji, deleteWords } = useDeck();
    const [tab, setTab] = useState<Tab>('cards');
    const [hiddenLists, setHiddenLists] = useState({ word: false, kanji: false });
    const [characterId, setCharacter] = useState('');
    const [addingKanji, setAddingKanji] = useState(false);
    const [editingKanji, setEditingKanji] = useState(false);
    const [kanjiFlipped, setKanjiFlipped] = useState(false);
    const [wordId, setWordId] = useState('');
    const [wordFlipped, setWordFlipped] = useState(false);
    const [selectedParts, setSelectedParts] = useState<Part[]>([]);
    const [wordSearch, setWordSearch] = useState('');
    const [kanjiSearch, setKanjiSearch] = useState('');
    const [pendingDeletion, setPendingDeletion] = useState<Word[]>();
    const [pendingKanjiDeletion, setPendingKanjiDeletion] = useState<string[]>();
    const [editor, setEditor] = useState<{ word?: Word; target?: string }>();
    const [wordCollections, setWordCollections] = useState<string[]>([]);
    const [kanjiCollections, setKanjiCollections] = useState<string[]>([]);
    const [quiz, setQuiz] = useState<{ kind: CardKind; filters: Partial<QuizFilters> }>();
    const activeQuiz = quiz && quiz.kind === kind ? quiz : undefined;
    const vocabulary = Object.values(words);
    function textbookPrompt(kind: CardKind) {
        const forKanji = kind === 'kanji';
        return (
            <div className={styles.emptyWords}>
                <p>{forKanji
                    ? 'Добавьте коллекцию из учебника или свой первый кандзи.'
                    : 'Добавьте коллекцию из учебника или своё первое слово.'}</p>
                <div className={styles.emptyWordsActions}>
                    <button type="button" className={styles.primary} onClick={() => setTab('collections')}>
                        Перейти к коллекциям
                    </button>
                    <button type="button" onClick={() => forKanji ? setAddingKanji(true) : setEditor({})}>
                        {forKanji ? 'Добавить кандзи' : 'Добавить слово'}
                    </button>
                </div>
            </div>
        );
    }

    function emptyPreview(kind: CardKind) {
        if (!redesigned) return hiddenLists[kind] && textbookPrompt(kind);
        return (
            <div className={styles.emptyCardPreview}>
                <span aria-hidden="true" lang="ja">{kind === 'kanji' ? '字' : '語'}</span>
                {textbookPrompt(kind)}
            </div>
        );
    }

    const activeWordCollections = wordCollections.filter((id) => collections.some((collection) => collection.id === id));
    const activeKanjiCollections = kanjiCollections.filter((id) => collections.some((collection) => collection.id === id));
    const wordIds = collectionCardIds(collections, activeWordCollections);
    const kanjiIds = collectionCardIds(collections, activeKanjiCollections);
    const filteredWords = vocabulary.filter((word) =>
        (!selectedParts.length || selectedParts.includes(word.part)) && (!wordIds || wordIds.has(word.id)) && matchesWordSearch(word, wordSearch)
    );
    const wordSelection = useListSelection(filteredWords.map(({ id }) => id));
    const characters = Object.values(kanji);
    const filteredKanji = characters.filter((entry) =>
        (!kanjiIds || kanjiIds.has(entry.character)) && matchesKanjiSearch(entry, kanjiSearch)
    ).sort(compareKanjiTranslations);
    const kanjiSelection = useListSelection(filteredKanji.map(({ character }) => character));
    const selectedKanji = filteredKanji.find(({ character }) => character === (linkedCharacter || characterId)) ?? filteredKanji[0];
    const character = selectedKanji?.character ?? '';
    const standaloneWord = selectedKanji && vocabulary.find(({ text }) => text === character);
    const selectedWord = filteredWords.find(({ id }) => id === wordId) ?? filteredWords[0];
    const wordIndex = filteredWords.findIndex(({ id }) => id === selectedWord?.id);
    const kanjiIndex = filteredKanji.findIndex((entry) => entry.character === character);

    function showGroups() {
        setTab('cards');
        setQuiz(undefined);
        setSearchParams({});
    }

    function openKanji(next: string) {
        ensureKanji(next);
        if (kanjiIds && !kanjiIds.has(next)) setKanjiCollections([]);
        if (kanjiSearch.trim() && (!kanji[next] || !matchesKanjiSearch(kanji[next], kanjiSearch))) setKanjiSearch('');
        setCharacter(next);
        setKanjiFlipped(false);
        if (kind === 'kanji' && linkedCharacter && linkedCharacter !== next) {
            setSearchParams({ deck: 'kanji', character: next }, { replace: true });
        }
    }

    function showKanji(next: string) {
        openKanji(next);
        if (kind === 'word') {
            setSearchParams({ deck: 'kanji', character: next });
        }
    }

    function openWord(id: string) {
        setWordId(id);
        setWordFlipped(false);
    }

    function filterWords(value: Part | '') {
        setSelectedParts((previous) => {
            if (!value) return [];
            return previous.includes(value) ? previous.filter((entry) => entry !== value) : [...previous, value];
        });
        openWord('');
    }

    function openQuiz(filters: Partial<QuizFilters>) {
        if (kind) setQuiz({ kind, filters });
    }

    const listQuizFilters = kind === 'word'
        ? { collections: activeWordCollections, parts: selectedParts, search: wordSearch }
        : { collections: activeKanjiCollections, search: kanjiSearch };
    const quizLink = (
        <button type="button" className={styles.primary}
            disabled={kind === 'kanji' ? !filteredKanji.some(hasKanjiTranslation) : filteredWords.length === 0}
            onClick={() => openQuiz(listQuizFilters)}>Начать диктант</button>
    );
    const collectionFilter = kind && (
        <MultiFilter label="Коллекции" all="Все коллекции" hideLabel
            options={collections.filter((entry) => entry.kind === kind)}
            selected={listQuizFilters.collections} onChange={(selection) => {
                if (kind === 'word') {
                    setWordCollections(selection);
                    openWord('');
                } else {
                    setKanjiCollections(selection);
                    setCharacter('');
                    setKanjiFlipped(false);
                    if (linkedCharacter) setSearchParams({ deck: 'kanji' }, { replace: true });
                }
            }} />
    );

    if (redesigned && !kind) {
        const groups = [
            { id: 'words', title: 'Слова', glyph: vocabulary[0]?.text ?? '語', description: 'Запоминай лексику и её перевод.' },
            { id: 'kanji', title: 'Кандзи', glyph: characters[0]?.character ?? '字', description: 'Учи иероглифы и варианты чтения.' },
        ];
        return (
            <section className={styles.overview} aria-labelledby="japanese-title">
                <div className={styles.overviewHeading}>
                    <h1 id="japanese-title">Японский язык <span lang="ja">日本語</span></h1>
                    <p>Выбери колоду, чтобы повторить карточки или начать диктант.</p>
                </div>
                <div className={styles.overviewDecks}>
                    {groups.map(({ id, title, glyph, description }) => (
                        <Link key={id} to={`?deck=${id}`} data-deck={id} className={styles.overviewLink}
                            onClick={() => { setQuiz(undefined); setTab('cards'); }}>
                            <span className={styles.deckSymbol} lang="ja" aria-hidden="true">{glyph}</span>
                            <div className={styles.deckInfo}>
                                <div><h2>{title}</h2><p>{description}</p></div>
                                <span className={styles.deckArrow}><ArrowIcon /></span>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>
        );
    }

    return (
        <div className={styles.app} data-overview={!kind} data-redesigned={redesigned || undefined}
            data-viewport-workspace={redesigned && !!kind && !activeQuiz || undefined}>
            <div className={styles.intro}>
                {kind && (
                    <button type="button" className={styles.iconButton} aria-label="К группам карточек" onClick={showGroups}>
                        <ArrowIcon style={{ transform: 'rotate(180deg)' }} />
                    </button>
                )}
                <h1 id="japanese-title" lang={kind ? undefined : 'ja'}>{kind === 'word' ? 'Слова' : kind === 'kanji' ? 'Кандзи' : '日本語'}</h1>
            </div>

            {!kind && (
                <div className={styles.decks}>
                    <section className={styles.deck}>
                        <h2>Слова</h2>
                        <Link to="?deck=words" onClick={() => { setQuiz(undefined); setTab('cards'); }} className={`${styles.card} ${styles.wordStack} ${styles.deckPreview}`}
                            aria-label="Открыть список слов">
                            <span lang="ja">{vocabulary[0]?.text ?? '語'}</span>
                        </Link>
                    </section>
                    <section className={styles.deck}>
                        <h2>Кандзи</h2>
                        <Link to="?deck=kanji" onClick={() => { setQuiz(undefined); setTab('cards'); }} className={`${styles.card} ${styles.wordStack} ${styles.deckPreview}`}
                            aria-label="Открыть список кандзи">
                            <span lang="ja">{characters[0]?.character ?? '字'}</span>
                        </Link>
                    </section>
                </div>
            )}

            {kind && (
                <nav className={styles.tabs} aria-label={kind === 'word' ? 'Разделы слов' : 'Разделы кандзи'}>
                    <div className={redesigned ? `${styles.segments} ${site.slidingSegments}` : styles.segments} role="group" aria-label="Режим">
                        {(Object.keys(tabs) as Tab[]).map((name) => (
                            <button key={name} aria-pressed={tab === name} onClick={() => {
                                if (tab === name) return;
                                setQuiz(undefined);
                                setTab(name);
                            }}>{tabs[name]}</button>
                        ))}
                    </div>
                </nav>
            )}

            {kind === 'word' && tab === 'cards' && !activeQuiz && (
                <CardWorkspace hidden={hiddenLists.word} listLabel="Все слова" toolbarAction={quizLink} redesigned={redesigned}
                    onToggle={() => setHiddenLists((current) => ({ ...current, word: !current.word }))}
                    card={
                        <section className={`${styles.deck} ${styles.cardWorkspaceStage}`} aria-labelledby="japanese-title">
                            {!selectedWord && !!vocabulary.length && (
                                <p className={styles.cardWorkspaceHint}>В списке нет слов для показа.</p>
                            )}
                            {!vocabulary.length && emptyPreview('word')}
                            {selectedWord && (
                                <div className={styles.card}>
                                    <div className={styles.cardActions}>
                                        {wordFlipped
                                            ? <IconButton icon="edit" label="Редактировать слово" onClick={() => setEditor({ word: selectedWord })} />
                                            : <PartBadge word={selectedWord} />}
                                    </div>
                                    <button className={styles.flipSurface} aria-pressed={wordFlipped} aria-label="Перевернуть карточку"
                                        onClick={() => setWordFlipped(!wordFlipped)} />
                                    <div className={`${styles.cardFace} ${styles.wordFace}`}>
                                        {wordFlipped
                                            ? <div key={`reverse-${selectedWord.id}`} className={styles.wordTranslation}
                                                role="region" aria-label="Перевод" tabIndex={0} onClick={() => {
                                                    if (window.getSelection()?.isCollapsed !== false) setWordFlipped(false);
                                                }}>
                                                <strong>{selectedWord.translation}</strong>
                                            </div>
                                            : <strong key={selectedWord.id} className={styles.written}><WordReading word={selectedWord} openKanji={showKanji} /></strong>}
                                    </div>
                                </div>
                            )}
                            {selectedWord && (
                                <div className={styles.deckNav}>
                                    <IconButton icon="back" label="Предыдущее слово" disabled={wordIndex <= 0}
                                        onClick={() => openWord(filteredWords[wordIndex - 1].id)} />
                                    <span>{wordIndex + 1} / {filteredWords.length}</span>
                                    <IconButton icon="next" label="Следующее слово" disabled={wordIndex >= filteredWords.length - 1}
                                        onClick={() => openWord(filteredWords[wordIndex + 1].id)} />
                                </div>
                            )}
                        </section>
                    }>
                    <div className={styles.cardWorkspaceFilters}>
                        <div className={styles.filters} role="group" aria-label={redesigned ? 'Части речи' : 'Part of speech'}>
                            {wordFilters.map((value) => (
                                <button key={value} data-part={value} aria-pressed={value ? selectedParts.includes(value) : !selectedParts.length}
                                    aria-label={value ? parts[value] : redesigned ? 'Все части речи' : 'All parts of speech'}
                                    title={value ? parts[value] : redesigned ? 'Все части речи' : 'All parts of speech'} onClick={() => filterWords(value)}>
                                    {value ? partLabels[value] : 'Все'}
                                </button>
                            ))}
                        </div>
                        {collectionFilter}
                    </div>
                    <div className={styles.deckList}>
                        <div className={styles.listHeading}>
                            <h2>Все слова <span className={styles.meta}>{filteredWords.length}</span></h2>
                            {wordSelection.selectedIds.length > 0 && (
                                <button type="button" className={styles.bulkRemove} onClick={() =>
                                    setPendingDeletion(wordSelection.selectedIds.map((id) => words[id]))
                                }>Удалить выбранные ({wordSelection.selectedIds.length})</button>
                            )}
                            <div className={styles.wordListActions}>
                                <ExpandableSearch label="Поиск слов" placeholder="Слово или перевод"
                                    value={wordSearch} onChange={(value) => {
                                        setWordSearch(value);
                                        openWord('');
                                    }} />
                                {(filteredWords.length > 0 || wordSelection.enabled) && (
                                    <ListSelectionToggle enabled={wordSelection.enabled} onToggle={wordSelection.toggleMode} />
                                )}
                                <IconButton icon="add" label="Добавить слово" className={styles.primary} onClick={() => setEditor({})} />
                            </div>
                        </div>
                        <div className={styles.cardWorkspaceTable} role="region" aria-label="Список карточек" tabIndex={0}>
                            {filteredWords.length ? (
                                <table>
                                    <thead><tr>
                                        {wordSelection.enabled && (
                                            <th scope="col" className={styles.selectionCell}>
                                                <ListCheckbox label="Выбрать все личные слова в текущем списке" checked={wordSelection.allSelected}
                                                    mixed={!wordSelection.allSelected && wordSelection.selectedIds.length > 0}
                                                    onChange={wordSelection.toggleAll} />
                                            </th>
                                        )}
                                        <th scope="col">Слово</th><th scope="col">Перевод</th><th scope="col">Part of speech</th>
                                        <th scope="col"><span className={styles.screenReaderOnly}>Действия</span></th>
                                    </tr></thead>
                                    <tbody>{filteredWords.map((word) => (
                                        <tr key={word.id} {...(wordSelection.enabled ? wordSelection.rowProps(word.id) : {
                                            className: styles.selectableRow,
                                            onClick: (event: React.MouseEvent<HTMLTableRowElement>) => {
                                                if (event.target instanceof Element && event.target.closest('button')) return;
                                                openWord(word.id);
                                            },
                                        })}>
                                            {wordSelection.enabled && (
                                                <td className={styles.selectionCell}>
                                                    <ListCheckbox label={`Выбрать слово ${word.text}`}
                                                        checked={wordSelection.selectedIds.includes(word.id)} onChange={() => wordSelection.toggle(word.id)} />
                                                </td>
                                            )}
                                            <td>
                                                {wordSelection.enabled ? <WordReading word={word} floating /> : (
                                                    <button type="button" className={styles.tableCardLink} aria-label={`Открыть карточку ${word.text}`}
                                                        onClick={() => openWord(word.id)}>
                                                        <WordReading word={word} floating />
                                                    </button>
                                                )}
                                            </td>
                                            <td>{word.translation}</td>
                                            <td>{parts[word.part]}{word.verbGroup && ` · group ${word.verbGroup}`}</td>
                                            <td className={styles.wordActions}>
                                                <IconButton icon="trash" label={`Удалить слово ${word.text}`}
                                                    onClick={() => setPendingDeletion([word])} />
                                            </td>
                                        </tr>
                                    ))}</tbody>
                                </table>
                            ) : vocabulary.length ? (
                                <p>{wordSearch.trim() ? 'По этому запросу ничего не найдено.' : 'В списке пока нет слов.'}</p>
                            ) : textbookPrompt('word')}
                        </div>
                    </div>
                </CardWorkspace>
            )}
            {kind === 'kanji' && tab === 'cards' && !activeQuiz && (
                <CardWorkspace hidden={hiddenLists.kanji} listLabel="Все кандзи" toolbarAction={quizLink} redesigned={redesigned}
                    onToggle={() => setHiddenLists((current) => ({ ...current, kanji: !current.kanji }))}
                    card={
                        <section className={`${styles.deck} ${styles.cardWorkspaceStage}`} aria-labelledby="japanese-title">
                            {!selectedKanji && characters.length > 0 && (
                                <p className={styles.cardWorkspaceHint}>В списке нет кандзи для показа.</p>
                            )}
                            {!characters.length && emptyPreview('kanji')}
                            {selectedKanji && (
                                <div className={styles.card}>
                                    <button className={kanjiFlipped ? styles.flipSurface : styles.cardFace}
                                        aria-label={`${character}: перевернуть карточку`} aria-pressed={kanjiFlipped}
                                        onClick={() => setKanjiFlipped(!kanjiFlipped)}>
                                        {!kanjiFlipped && <strong key={character} className={styles.written} lang="ja">{character}</strong>}
                                    </button>
                                    {kanjiFlipped ? (
                                        <div className={styles.kanjiBack}>
                                            <div className={styles.kanjiBackHeading}>
                                                <h2 onClick={() => {
                                                    if (window.getSelection()?.isCollapsed !== false) setKanjiFlipped(false);
                                                }}>{selectedKanji.translation || 'Перевод не указан'}</h2>
                                                <div className={styles.cardActions}>
                                                    <IconButton icon="edit" label="Редактировать кандзи и слова" onClick={() => setEditingKanji(true)} />
                                                    <IconButton icon="add" label="Добавить слово" className={styles.primary}
                                                        onClick={() => setEditor({ target: character })} />
                                                </div>
                                            </div>
                                            <KanjiReadings kanji={selectedKanji} words={vocabulary} onFlip={() => setKanjiFlipped(false)}
                                                openKanji={showKanji} deleteWord={(word) => setPendingDeletion([word])} />
                                        </div>
                                    ) : standaloneWord && <div className={styles.cardActions}><PartBadge word={standaloneWord} /></div>}
                                </div>
                            )}
                            {selectedKanji && (
                                <div className={styles.deckNav}>
                                    <IconButton icon="back" label="Предыдущий кандзи" disabled={kanjiIndex <= 0}
                                        onClick={() => openKanji(filteredKanji[kanjiIndex - 1].character)} />
                                    <span>{kanjiIndex + 1} / {filteredKanji.length}</span>
                                    <IconButton icon="next" label="Следующий кандзи" disabled={kanjiIndex >= filteredKanji.length - 1}
                                        onClick={() => openKanji(filteredKanji[kanjiIndex + 1].character)} />
                                </div>
                            )}
                        </section>
                    }>
                    <div className={styles.cardWorkspaceFilters}>
                        {collectionFilter}
                    </div>
                    <div className={styles.deckList}>
                        <div className={styles.listHeading}>
                            <h2>Все кандзи <span className={styles.meta}>{filteredKanji.length}</span></h2>
                            {kanjiSelection.selectedIds.length > 0 && (
                                <button type="button" className={styles.bulkRemove} onClick={() =>
                                    setPendingKanjiDeletion(kanjiSelection.selectedIds)
                                }>Удалить выбранные ({kanjiSelection.selectedIds.length})</button>
                            )}
                            <div className={styles.wordListActions}>
                                <ExpandableSearch label="Поиск кандзи" placeholder="Кандзи или перевод"
                                    value={kanjiSearch} onChange={(value) => {
                                        setKanjiSearch(value);
                                        setCharacter('');
                                        setKanjiFlipped(false);
                                        if (linkedCharacter) setSearchParams({ deck: 'kanji' }, { replace: true });
                                    }} />
                                {(filteredKanji.length > 0 || kanjiSelection.enabled) && (
                                    <ListSelectionToggle enabled={kanjiSelection.enabled} onToggle={kanjiSelection.toggleMode} />
                                )}
                                <IconButton icon="add" label="Добавить кандзи" className={styles.primary} onClick={() => setAddingKanji(true)} />
                            </div>
                        </div>
                        <div className={styles.cardWorkspaceTable} role="region" aria-label="Список карточек" tabIndex={0}>
                            {filteredKanji.length ? (
                                <table>
                                    <thead><tr>
                                        {kanjiSelection.enabled && (
                                            <th scope="col" className={styles.selectionCell}>
                                                <ListCheckbox label="Выбрать все кандзи в текущем списке" checked={kanjiSelection.allSelected}
                                                    mixed={!kanjiSelection.allSelected && kanjiSelection.selectedIds.length > 0}
                                                    onChange={kanjiSelection.toggleAll} />
                                            </th>
                                        )}
                                        <th scope="col">Кандзи</th><th scope="col">Перевод</th>
                                        <th scope="col"><span className={styles.screenReaderOnly}>Действия</span></th>
                                    </tr></thead>
                                    <tbody>{filteredKanji.map((entry) => (
                                        <tr key={entry.character} {...(kanjiSelection.enabled ? kanjiSelection.rowProps(entry.character) : {
                                            className: styles.selectableRow,
                                            onClick: (event: React.MouseEvent<HTMLTableRowElement>) => {
                                                if (event.target instanceof Element && event.target.closest('button')) return;
                                                showKanji(entry.character);
                                            },
                                        })}>
                                            {kanjiSelection.enabled && (
                                                <td className={styles.selectionCell}>
                                                    <ListCheckbox label={`Выбрать кандзи ${entry.character}`}
                                                        checked={kanjiSelection.selectedIds.includes(entry.character)}
                                                        onChange={() => kanjiSelection.toggle(entry.character)} />
                                                </td>
                                            )}
                                            <td>
                                                <KanjiReading card={entry} onOpen={kanjiSelection.enabled ? undefined : () => showKanji(entry.character)} />
                                            </td>
                                            <td>{entry.translation || '—'}</td>
                                            <td className={styles.wordActions}>
                                                <IconButton icon="trash" label={`Удалить кандзи ${entry.character}`}
                                                    onClick={() => setPendingKanjiDeletion([entry.character])} />
                                            </td>
                                        </tr>
                                    ))}</tbody>
                                </table>
                            ) : characters.length ? (
                                <p>{kanjiSearch.trim() ? 'По этому запросу ничего не найдено.' : 'В списке пока нет кандзи.'}</p>
                            ) : textbookPrompt('kanji')}
                        </div>
                    </div>
                </CardWorkspace>
            )}

            {pendingDeletion && (
                <EditDialog title={pendingDeletion.length === 1 ? `Удалить «${pendingDeletion[0].text}»?` : `Удалить выбранные слова (${pendingDeletion.length})?`} onClose={() => setPendingDeletion(undefined)}>
                    <p>Выбранные слова исчезнут из общего списка, карточек кандзи и коллекций.</p>
                    <div className={styles.deleteActions}>
                        <button type="button" autoFocus onClick={() => setPendingDeletion(undefined)}>Отмена</button>
                        <button type="button" className={styles.deleteConfirm} onClick={() => {
                            const ids = pendingDeletion.map(({ id }) => id);
                            if (ids.includes(wordId)) openWord('');
                            deleteWords(ids);
                            wordSelection.reset();
                            setPendingDeletion(undefined);
                        }}>Удалить</button>
                    </div>
                </EditDialog>
            )}
            {pendingKanjiDeletion && (
                <EditDialog title={pendingKanjiDeletion.length === 1
                    ? `Удалить «${pendingKanjiDeletion[0]}»?` : `Удалить выбранные кандзи (${pendingKanjiDeletion.length})?`}
                    onClose={() => setPendingKanjiDeletion(undefined)}>
                    <p>Карточки исчезнут из списка «Все кандзи» и коллекций. Связанные слова останутся в списке слов.</p>
                    <div className={styles.deleteActions}>
                        <button type="button" autoFocus onClick={() => setPendingKanjiDeletion(undefined)}>Отмена</button>
                        <button type="button" className={styles.deleteConfirm} onClick={() => {
                            deleteKanji(pendingKanjiDeletion);
                            if (pendingKanjiDeletion.includes(character)) {
                                setCharacter('');
                                setKanjiFlipped(false);
                                if (linkedCharacter) setSearchParams({ deck: 'kanji' }, { replace: true });
                            }
                            kanjiSelection.reset();
                            setPendingKanjiDeletion(undefined);
                        }}>Удалить</button>
                    </div>
                </EditDialog>
            )}
            {addingKanji && (
                <KanjiEditor words={vocabulary} onClose={() => setAddingKanji(false)} onSave={(card) => openKanji(card.character)} />
            )}
            {activeQuiz && <Quiz key={activeQuiz.kind} kind={activeQuiz.kind} initialFilters={activeQuiz.filters}
                onExit={() => setQuiz(undefined)} />}
            {kind && tab === 'collections' && (
                <div className={styles.collectionView} hidden={!!activeQuiz}>
                    <Collections key={kind} kind={kind} review={(id) => openQuiz({ collections: [id] })} />
                </div>
            )}
            {editingKanji && selectedKanji && (
                <KanjiEditor key={character} kanji={selectedKanji} words={vocabulary} onClose={() => setEditingKanji(false)}
                    onSave={() => setKanjiFlipped(true)} />
            )}
            {editor && (
                <WordEditor {...editor} words={vocabulary} onClose={() => setEditor(undefined)} onSave={(word) => {
                    if (editor.target) {
                        setKanjiFlipped(true);
                    } else {
                        if (selectedParts.length && !selectedParts.includes(word.part)) setSelectedParts([]);
                        openWord(word.id);
                    }
                    setEditor(undefined);
                }} />
            )}
        </div>
    );
}
