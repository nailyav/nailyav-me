import React, { useState } from 'react';
import { CardKind, CardRef, collectionCardIds, hasKanjiTranslation, mistakesId, Part, useDeck } from './model';
import { Example, WordReading } from './CardText';
import { matchesKanjiSearch, matchesWordSearch } from './characters';
import { KanjiReadings } from './KanjiReadings';
import { EditDialog, IconButton } from './Controls';
import styles from './JapaneseApp.module.scss';

type Face = 'word' | 'translation' | 'kanji';
const faceLabels: Record<Face, string> = { word: 'Слово', translation: 'Перевод', kanji: 'Кандзи' };
type Run = {
    cards: CardRef[];
    front: Face;
    back: Face;
    index: number;
    wrong: CardRef[];
    correct: number;
};
const refKey = ({ kind, id }: CardRef) => `${kind}:${id}`;

export type QuizFilters = { collections: string[]; parts: Part[]; search: string };

function createRun(entries: CardRef[], front: Face, back: Face): Run {
    const cards = [...entries];
    for (let index = cards.length - 1; index > 0; index--) {
        const other = Math.floor(Math.random() * (index + 1));
        [cards[index], cards[other]] = [cards[other], cards[index]];
    }
    return { cards, front, back, index: 0, wrong: [], correct: 0 };
}

export function Quiz({ initialFilters, kind, onExit }: {
    initialFilters: Partial<QuizFilters>;
    kind: CardKind;
    onExit: () => void;
}) {
    const { words, kanji, collections, saveCollection } = useDeck();
    const vocabulary = Object.values(words);
    const [run, setRun] = useState(() => {
        const { collections: selectedCollections = [], parts = [], search = '' } = initialFilters;
        const allowed = collectionCardIds(collections, selectedCollections);
        const candidates: CardRef[] = kind === 'word'
            ? vocabulary.filter((word) => (!parts.length || parts.includes(word.part)) && matchesWordSearch(word, search))
                .map(({ id }) => ({ kind, id }))
            : Object.values(kanji).filter((entry) => hasKanjiTranslation(entry) && matchesKanjiSearch(entry, search))
                .map(({ character }) => ({ kind, id: character }));
        const cards = candidates.filter(({ id }) => !allowed || allowed.has(id));
        return kind === 'kanji' ? createRun(cards, 'translation', 'kanji') : createRun(cards, 'word', 'translation');
    });
    const [flipped, setFlipped] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const repeatCards = run.wrong.filter(({ kind, id }) => kind !== 'kanji' || hasKanjiTranslation(kanji[id]));

    function grade(correct: boolean) {
        if (!run.cards[run.index]) return;
        const index = run.index + 1;
        const wrong = correct ? run.wrong : [...run.wrong, run.cards[run.index]];
        setRun({ ...run, index, wrong, correct: run.correct + Number(correct) });
        setFlipped(false);
        const reviewed = run.cards[run.index];
        const previous = collections.find(({ id }) => id === mistakesId(kind))?.cards ?? [];
        const remaining = previous.filter((item) => refKey(item) !== refKey(reviewed));
        if (!correct || previous.length !== remaining.length) {
            saveCollection({
                id: mistakesId(kind),
                kind,
                name: 'Ошибки',
                cards: correct ? remaining : [...remaining, reviewed],
            });
        }
    }

    const current = run.cards[run.index];
    if (!current) return (
        <section className={styles.panel}>
            <h2>{run.cards.length ? 'Диктант завершён' : 'Нет карточек для диктанта'}</h2>
            {run.cards.length > 0 && <p>Верно: {run.correct} · Ошибки: {run.wrong.length}</p>}
            <div className={`${styles.row} ${styles.quizResults}`}>
                <IconButton icon="back" label="Назад к списку" onClick={onExit}>
                    Назад к списку
                </IconButton>
                <button disabled={!repeatCards.length} className={styles.primary} onClick={() => {
                    setRun(createRun(repeatCards, run.front, run.back));
                    setFlipped(false);
                }}>
                    Повторить ошибки
                </button>
            </div>
        </section>
    );
    const face = flipped ? run.back : run.front;
    const kanjiEntry = current.kind === 'kanji' ? kanji[current.id] : undefined;
    const kanjiDetails = flipped && face === 'translation' ? kanjiEntry : undefined;
    const word = words[current.id];
    return (
        <section className={styles.panel}>
            <div className={`${styles.row} ${styles.quizProgress}`}>
                <button type="button" className={styles.primary} onClick={() => setRun({ ...run, index: run.cards.length })}>
                    Завершить диктант
                </button>
                <span>Верно: {run.correct} · Ошибки: {run.wrong.length}</span>
                <IconButton icon="settings" label="Настройки диктанта" aria-haspopup="dialog" onClick={() => setSettingsOpen(true)} />
            </div>
            <div className={styles.card}>
                <button
                    className={kanjiDetails ? styles.flipSurface : styles.cardFace}
                    onClick={() => setFlipped((previous) => !previous)}
                    aria-pressed={flipped}
                    aria-label={kanjiDetails ? 'Перевернуть карточку' : undefined}
                    title="Перевернуть карточку"
                >
                    {!kanjiDetails && (face === 'kanji'
                        ? <strong className={styles.written} lang="ja">{current.id}</strong>
                        : face === 'word'
                            ? <strong className={`${styles.written} ${styles.quizWord}`}>
                                {flipped ? <Example word={word} /> : <WordReading word={word} />}
                            </strong>
                            : <strong>{kanjiEntry?.translation ?? word?.translation}</strong>
                    )}
                </button>
                {kanjiDetails && (
                    <div className={`${styles.kanjiBack} ${styles.quizKanjiBack}`}>
                        <h2>{kanjiDetails.translation}</h2>
                        <KanjiReadings key={kanjiDetails.character} kanji={kanjiDetails} words={vocabulary} onFlip={() => setFlipped(false)} />
                    </div>
                )}
            </div>
            <div className={styles.deckNav}>
                <IconButton icon="close" label="Неверно" onClick={() => grade(false)} />
                <span aria-live="polite">{run.index + 1} / {run.cards.length}</span>
                <IconButton icon="save" label="Верно" onClick={() => grade(true)} />
            </div>
            {settingsOpen && (
                <EditDialog title="Стороны карточки" onClose={() => setSettingsOpen(false)}>
                    <div className={styles.quizSides} data-kind={kind}>
                        <div className={styles.quizSide}>
                            <span>Лицевая сторона</span>
                            <strong>{faceLabels[run.front]}</strong>
                        </div>
                        <IconButton icon="swap" label="Поменять стороны местами" onClick={() => {
                            setRun((previous) => ({ ...previous, front: previous.back, back: previous.front }));
                            setFlipped(false);
                        }} />
                        <div className={styles.quizSide}>
                            <span>Обратная сторона</span>
                            <strong>{faceLabels[run.back]}</strong>
                        </div>
                        <span className={styles.screenReaderOnly} aria-live="polite">
                            Лицевая сторона: {faceLabels[run.front]}. Обратная сторона: {faceLabels[run.back]}.
                        </span>
                    </div>
                </EditDialog>
            )}
        </section>
    );
}
