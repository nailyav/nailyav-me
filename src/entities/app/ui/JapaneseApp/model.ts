import { create } from 'zustand';
import { kanjiIn } from './characters';
import { starterExamples, starterKanji, starterVocabulary } from './starterData';

export { isKanji, kanjiIn } from './characters';

export const parts = {
    noun: 'Noun',
    verb: 'Verb',
    adjective: 'Adjective',
    adverb: 'Adverb',
    particle: 'Particle',
    pronoun: 'Pronoun',
    determiner: 'Determiner',
    conjunction: 'Conjunction',
    expression: 'Expression',
    other: 'Other',
};

export type Part = keyof typeof parts;
export type ReadingType = 'on' | 'kun' | '';
export type CharacterReading = { reading: string; type: ReadingType };
export type Word = {
    id: string;
    text: string;
    kana: string;
    translation: string;
    part: Part;
    verbGroup: string;
    lesson: string;
    readings: Record<number, CharacterReading>;
};
export type Kanji = { character: string; translation: string; on?: string; kun?: string; lesson?: string };
export const hasKanjiTranslation = (card?: Kanji) => Boolean(card?.translation.trim());
export const compareKanjiTranslations = (a?: Kanji, b?: Kanji) =>
    Number(hasKanjiTranslation(b)) - Number(hasKanjiTranslation(a));
export type CardKind = 'word' | 'kanji';
export type CardRef = { kind: CardKind; id: string };
export type Collection = { id: string; name: string; kind: CardKind; cards: CardRef[] };

type WordCollectionTarget = Pick<Collection, 'id' | 'name'>;
export type WordUpdate = { word: Word; targets?: WordCollectionTarget[] };

export const mistakesId = (kind: CardKind) => `mistakes:${kind}`;

export function collectionCardIds(collections: Collection[], selected: string[]) {
    if (!selected.length) return undefined;
    const ids = new Set(selected);
    return new Set(collections.filter(({ id }) => ids.has(id)).flatMap(({ cards }) => cards.map(({ id }) => id)));
}

interface Deck {
    kanji: Record<string, Kanji>;
    words: Record<string, Word>;
    collections: Collection[];
    deletedStarterWords: string[];
    deletedKanji: string[];
    kanjiCatalogVersion: number;
    textbookExamplesVersion: number;
    ensureKanji: (character: string) => void;
    saveKanji: (card: Kanji, collectionIds?: string[], examples?: WordUpdate[]) => void;
    deleteKanji: (characters: string[]) => void;
    saveWord: (word: Word, targets?: WordCollectionTarget[]) => void;
    deleteWords: (ids: string[]) => void;
    saveCollection: (collection: Collection) => void;
    deleteCollection: (id: string) => void;
    importTextbookCollection: (id: string) => void;
}

export type DeckData = Pick<Deck, 'kanji' | 'words' | 'collections' | 'deletedStarterWords' | 'deletedKanji' | 'kanjiCatalogVersion' | 'textbookExamplesVersion'>;

export type SavedDeckData = Partial<Omit<DeckData, 'collections'>> & {
    collections?: (Omit<Collection, 'kind'> & { kind?: CardKind })[];
};

const sharedWords: Record<string, Word> = Object.create(null);
// Original lessons come first so later occurrences keep the existing card data.
for (const lesson of [
    ...starterVocabulary.slice(0, 2), ...starterExamples.slice(0, 2),
    ...starterVocabulary.slice(2, 5), ...starterExamples.slice(2, 5),
    ...starterVocabulary.slice(5), ...starterExamples.slice(5),
]) {
    for (const word of lesson) sharedWords[word.id] ??= word;
}

const textbookKanji = Object.fromEntries(starterKanji.flat().map((card) => [card.character, card]));
export const textbookCards: {
    words: Readonly<Record<string, Word>>;
    kanji: Readonly<Record<string, Kanji>>;
} = { words: sharedWords, kanji: textbookKanji };

const legacyDefaultKanji = new Set(starterKanji.slice(0, 2).flat().map(({ character }) => character));
const kanjiCatalogVersion = 2;
const textbookExamplesVersion = 1;
const textbookExamplesByLesson = new Map<string, readonly Word[]>(starterExamples.map((examples, index) =>
    [`starter-kanji-${index + 1}`, examples] as const
));

function legacyPlaceholderBatch(lessons: Word[][]) {
    return [...new Set(lessons.flatMap((lesson) => lesson.flatMap(({ text }) => kanjiIn(text))))]
        .filter((character) => !legacyDefaultKanji.has(character));
}

const legacyPlaceholderBatches = [
    legacyPlaceholderBatch([...starterVocabulary.slice(0, 5), ...starterExamples.slice(0, 5)]),
    legacyPlaceholderBatch([...starterVocabulary.slice(0, 2), ...starterExamples.slice(0, 2)]),
];

export const textbookCollections: Collection[] = [
    ...[
        { lessons: starterVocabulary, prefix: 'starter-words-', book: 'Minna no Nihongo' },
        { lessons: starterExamples, prefix: 'starter-basic-words-', book: 'Basic Kanji Book' },
    ].flatMap(({ lessons, prefix, book }) => lessons.map((entries, index): Collection => ({
        id: `${prefix}${index + 1}`,
        name: `${book} · урок ${index + 1}`,
        kind: 'word',
        cards: [...new Set(entries.map(({ id }) => id))].map((id) => ({ kind: 'word', id })),
    }))),
    ...starterKanji.map((entries, index): Collection => ({
        id: `starter-kanji-${index + 1}`,
        name: `Basic Kanji Book · урок ${index + 1}`,
        kind: 'kanji',
        cards: entries.map(({ character }) => ({ kind: 'kanji', id: character })),
    })),
];

const textbookCollectionsById = new Map(textbookCollections.map((collection) => [collection.id, collection]));

export const textbookCopyId = (id: string) => `imported:${id}`;

function includeWordKanji(kanji: DeckData['kanji'], text: string, deletedKanji: ReadonlySet<string>) {
    for (const character of kanjiIn(text)) {
        if (!deletedKanji.has(character)) kanji[character] ??= { character, translation: '' };
    }
}

function removeCollectionCards(collections: Collection[], kind: CardKind, removed: Set<string>) {
    return collections.map((collection) => {
        if (collection.kind !== kind) return collection;
        const cards = collection.cards.filter(({ id }) => !removed.has(id));
        return cards.length === collection.cards.length ? collection : { ...collection, cards };
    });
}

function copyTextbookWords(words: DeckData['words']) {
    const wordKey = ({ text, kana }: Word) => JSON.stringify([text, kana]);
    const idsBySpelling = new Map(Object.values(words).map((word) => [wordKey(word), word.id]));

    return (source: Word, acceptEditedWord = true) => {
        const originalId = `personal:${source.id}`;
        if (acceptEditedWord && words[originalId]) return originalId;

        const key = wordKey(source);
        const existingId = idsBySpelling.get(key);
        if (existingId) return existingId;

        let id = originalId;
        for (let suffix = 2; words[id]; suffix++) id = `${originalId}:${suffix}`;
        words[id] = {
            ...source,
            id,
            readings: Object.fromEntries(Object.entries(source.readings).map(([index, reading]) => [index, { ...reading }])),
        };
        idsBySpelling.set(key, id);
        return id;
    };
}

function examplesForKanji(character: string) {
    const lesson = textbookKanji[character]?.lesson;
    return (textbookExamplesByLesson.get(`starter-kanji-${lesson}`) ?? []).filter((word) => word.text.includes(character));
}

function addTextbookExamples(
    examples: Iterable<Word>,
    words: DeckData['words'],
    kanji: DeckData['kanji'],
    deletedKanji: ReadonlySet<string>,
) {
    const copyWord = copyTextbookWords(words);
    for (const example of examples) {
        const word = words[copyWord(example, false)];
        includeWordKanji(kanji, word.text, deletedKanji);
    }
}

function restoreImportedExamples(words: DeckData['words'], kanji: DeckData['kanji'], collections: Collection[], deletedKanji: ReadonlySet<string>) {
    const imported = new Set(Object.values(kanji).filter(({ character, lesson }) =>
        lesson && textbookKanji[character]?.lesson === lesson
    ).map(({ character }) => character));
    const examples = new Set<Word>();

    for (const collection of collections) {
        if (collection.kind !== 'kanji' || !collection.id.startsWith('imported:')) continue;
        const lesson = collection.id.slice('imported:'.length);
        const source = textbookCollectionsById.get(lesson);
        if (source?.kind !== 'kanji') continue;
        const currentIds = new Set(collection.cards.filter(({ id }) => kanji[id]).map(({ id }) => id));
        for (const { id } of source.cards) {
            if (currentIds.has(id)) imported.add(id);
        }
        if (source.cards.every(({ id }) => currentIds.has(id))) {
            for (const word of textbookExamplesByLesson.get(lesson) ?? []) examples.add(word);
        }
    }

    for (const character of imported) {
        for (const word of examplesForKanji(character)) examples.add(word);
    }
    addTextbookExamples(examples, words, kanji, deletedKanji);
}

function hasPersonalWordEdits(word: Word, shared: Word) {
    return word.text !== shared.text || word.kana !== shared.kana || word.translation !== shared.translation ||
        word.part !== shared.part || word.verbGroup !== shared.verbGroup ||
        JSON.stringify(word.readings) !== JSON.stringify(shared.readings);
}

export function withStarterData(data: SavedDeckData = {}): DeckData {
    const deletedKanji = new Set(data.deletedKanji);
    const legacyKanji = data.deletedKanji === undefined;
    const words: DeckData['words'] = {};
    for (const word of Object.values(data.words ?? {})) {
        const shared = sharedWords[word.id];
        if (!shared) {
            words[word.id] = word;
        } else if (hasPersonalWordEdits(word, shared)) {
            const id = `personal:${word.id}`;
            words[id] = { ...word, id };
        }
    }
    const copyTextbookWord = copyTextbookWords(words);

    const savedKanji = data.kanji ?? {};
    // Earlier versions saved an entire batch of blank kanji from the shared word catalog.
    const oldBatch = data.kanjiCatalogVersion === undefined ? legacyPlaceholderBatches.find((batch) =>
        batch.every((character) => savedKanji[character] || deletedKanji.has(character))
    ) : undefined;
    const placeholders = new Set(oldBatch);
    const referenced = new Set([
        ...Object.values(words).flatMap(({ text }) => kanjiIn(text)),
        ...(data.collections ?? []).flatMap(({ cards }) => cards.flatMap(({ kind, id }) => kind === 'kanji' ? [id] : [])),
    ]);
    const kanji: DeckData['kanji'] = {};
    for (const card of Object.values(savedKanji)) {
        const { character, translation, on, kun, lesson } = card;
        const source = textbookKanji[character];
        const wasSeeded = legacyKanji && legacyDefaultKanji.has(character) &&
            lesson === source.lesson && translation === source.translation && on === source.on && kun === source.kun;
        const wasPlaceholder = placeholders.has(character) && !referenced.has(character) && !translation && !on && !kun && !lesson;
        if (!wasSeeded && !wasPlaceholder && !deletedKanji.has(character)) kanji[character] = card;
    }

    for (const word of Object.values(words)) {
        includeWordKanji(kanji, word.text, deletedKanji);
    }

    // Older decks could directly reference the catalog from a personal collection.
    const collections = (data.collections ?? []).flatMap((collection): Collection[] => {
        const shared = textbookCollectionsById.get(collection.id);
        if (shared) {
            const lesson = collection.id.slice(collection.id.lastIndexOf('-') + 1);
            const defaultName = `${shared.kind === 'kanji' ? 'Кандзи' : 'Слова'} · урок ${lesson}`;
            const renamed = collection.name !== defaultName && collection.name !== shared.name;
            const sharedIds = new Set(shared.cards.map(({ id }) => id));
            if (shared.kind === 'kanji') {
                const savedIds = new Set(collection.cards.map(({ id }) => id));
                const changed = savedIds.size !== sharedIds.size || [...savedIds].some((id) => !sharedIds.has(id));
                if (!legacyKanji || (!renamed && !changed)) return [];
                collection = { ...collection, id: textbookCopyId(collection.id), kind: 'kanji' };
            } else {
                const personalCards = collection.cards.filter(({ id }) => words[`personal:${id}`] || !sharedIds.has(id));
                if (!renamed && !personalCards.length) return [];
                collection = { ...collection, id: `personal:${collection.id}`, cards: renamed ? collection.cards : personalCards };
            }
        }
        const cardsByKey = new Map<string, CardRef>();
        for (const card of collection.cards) {
            const source = card.kind === 'word' ? sharedWords[card.id] : undefined;
            const id = source ? copyTextbookWord(source) : card.id;
            if (source) includeWordKanji(kanji, words[id].text, deletedKanji);
            if (legacyKanji && card.kind === 'kanji' && data.kanji?.[id]) kanji[id] = data.kanji[id];
            if (Object.prototype.hasOwnProperty.call(card.kind === 'word' ? words : kanji, id)) {
                cardsByKey.set(`${card.kind}:${id}`, { ...card, id });
            }
        }
        const cards = [...cardsByKey.values()];
        if (collection.kind) return [{ ...collection, cards, kind: collection.kind }];
        const kinds = [...new Set(cards.map(({ kind }) => kind))];
        if (!kinds.length) kinds.push(collection.id.startsWith('starter-kanji-') ? 'kanji' : 'word');
        return kinds.map((kind, index) => ({
            ...collection,
            id: collection.id === 'mistakes' ? mistakesId(kind) : index === 0 ? collection.id : `${collection.id}:${kind}`,
            kind,
            cards: cards.filter((card) => card.kind === kind),
        }));
    });

    if (data.textbookExamplesVersion !== textbookExamplesVersion) {
        restoreImportedExamples(words, kanji, collections, deletedKanji);
    }

    return { kanji, words, collections, deletedStarterWords: [], deletedKanji: [...deletedKanji], kanjiCatalogVersion, textbookExamplesVersion };
}

export function deckData({ words, kanji, collections, deletedKanji, kanjiCatalogVersion, textbookExamplesVersion }: DeckData): DeckData {
    return { words, kanji, collections, deletedStarterWords: [], deletedKanji, kanjiCatalogVersion, textbookExamplesVersion };
}

function wordChanges({ kanji, words, collections, deletedKanji }: DeckData, { word, targets }: WordUpdate): Partial<DeckData> {
    const updatedKanji = { ...kanji };
    const blocked = new Set(deletedKanji);
    if (!words[word.id]) {
        for (const character of kanjiIn(word.text)) blocked.delete(character);
    }
    includeWordKanji(updatedKanji, word.text, blocked);
    const changes: Partial<DeckData> = { kanji: updatedKanji, words: { ...words, [word.id]: word } };
    if (blocked.size !== deletedKanji.length) changes.deletedKanji = [...blocked];
    if (targets) {
        const selected = new Set(targets.map(({ id }) => id));
        const existingIds = new Set(collections.map(({ id }) => id));
        const card: CardRef = { kind: 'word', id: word.id };
        changes.collections = collections.map((collection) => {
            if (collection.kind !== 'word' || collection.id === mistakesId('word')) return collection;

            const alreadyIncludesWord = collection.cards.some(({ id }) => id === word.id);
            const shouldIncludeWord = selected.has(collection.id);
            if (alreadyIncludesWord === shouldIncludeWord) return collection;

            const cards = shouldIncludeWord
                ? [...collection.cards, card]
                : collection.cards.filter(({ id }) => id !== word.id);
            return { ...collection, cards };
        });
        for (const target of targets) {
            if (existingIds.has(target.id)) continue;
            changes.collections.push({ ...target, kind: 'word', cards: [card] });
            existingIds.add(target.id);
        }
    }
    return changes;
}

export const useDeck = create<Deck>()((set) => ({
    ...withStarterData(),
    ensureKanji: (character) =>
        set(({ kanji, words, deletedKanji }) => {
            if (kanji[character]) return {};
            const blocked = new Set(deletedKanji);
            blocked.delete(character);
            const updatedKanji = { ...kanji, [character]: textbookKanji[character] ?? { character, translation: '' } };
            const examples = examplesForKanji(character);
            const updatedWords = examples.length ? { ...words } : words;
            addTextbookExamples(examples, updatedWords, updatedKanji, blocked);
            return {
                kanji: updatedKanji,
                words: updatedWords,
                deletedKanji: [...blocked],
            };
        }),
    saveKanji: (card, collectionIds, examples = []) =>
        set((state) => {
            const { kanji, collections, deletedKanji } = state;
            const selected = collectionIds && new Set(collectionIds);
            const changes = {
                ...deckData(state),
                kanji: { ...kanji, [card.character]: card },
                deletedKanji: deletedKanji.filter((id) => id !== card.character),
                collections: selected ? collections.map((collection) => {
                    if (collection.kind !== 'kanji' || collection.id === mistakesId('kanji')) return collection;
                    const included = collection.cards.some(({ id }) => id === card.character);
                    if (included === selected.has(collection.id)) return collection;
                    const cards = included
                        ? collection.cards.filter(({ id }) => id !== card.character)
                        : [...collection.cards, { kind: 'kanji' as const, id: card.character }];
                    return { ...collection, cards };
                }) : collections,
            };
            for (const example of examples) Object.assign(changes, wordChanges(changes, example));
            const textbookExamples = kanji[card.character] ? [] : examplesForKanji(card.character);
            if (textbookExamples.length) {
                changes.words = { ...changes.words };
                addTextbookExamples(textbookExamples, changes.words, changes.kanji, new Set(changes.deletedKanji));
            }
            return changes;
        }),
    deleteKanji: (characters) =>
        set(({ kanji, collections, deletedKanji }) => {
            const removed = new Set(characters.filter((character) => kanji[character]));
            if (!removed.size) return {};
            const updatedKanji = { ...kanji };
            for (const character of removed) delete updatedKanji[character];
            return {
                kanji: updatedKanji,
                collections: removeCollectionCards(collections, 'kanji', removed),
                deletedKanji: [...new Set([...deletedKanji, ...removed])],
            };
        }),
    saveWord: (word, targets) => set((state) => wordChanges(state, { word, targets })),
    deleteWords: (ids) =>
        set(({ words, collections }) => {
            const removed = new Set(ids.filter((id) => Object.prototype.hasOwnProperty.call(words, id)));
            if (!removed.size) return {};

            const updatedWords = { ...words };
            for (const id of removed) delete updatedWords[id];
            return {
                words: updatedWords,
                collections: removeCollectionCards(collections, 'word', removed),
            };
        }),
    saveCollection: (collection) =>
        set(({ collections }) => ({
            collections: collections.some(({ id }) => id === collection.id)
                ? collections.map((entry) => entry.id === collection.id ? collection : entry)
                : [...collections, collection],
        })),
    deleteCollection: (id) =>
        set(({ collections }) => ({
            collections: collections.filter((collection) => collection.id !== id || id === mistakesId(collection.kind)),
        })),
    importTextbookCollection: (sourceId) =>
        set(({ kanji, words, collections, deletedKanji }) => {
            const source = textbookCollectionsById.get(sourceId);
            const id = textbookCopyId(sourceId);
            if (!source || collections.some((collection) => collection.id === id)) return {};

            const updatedKanji = { ...kanji };
            if (source.kind === 'kanji') {
                const imported = new Set(source.cards.map(({ id }) => id));
                const blocked = new Set(deletedKanji.filter((character) => !imported.has(character)));
                for (const character of imported) {
                    const card = textbookKanji[character];
                    const existing = updatedKanji[character];
                    updatedKanji[character] = existing?.lesson ? existing : {
                        ...card,
                        translation: existing?.translation || card.translation,
                        on: existing?.on ?? card.on,
                        kun: existing?.kun ?? card.kun,
                    };
                }
                const updatedWords = { ...words };
                addTextbookExamples(textbookExamplesByLesson.get(sourceId) ?? [], updatedWords, updatedKanji, blocked);
                return {
                    kanji: updatedKanji,
                    words: updatedWords,
                    deletedKanji: [...blocked],
                    collections: [...collections, { ...source, id, cards: source.cards.map((card) => ({ ...card })) }],
                };
            }

            const updatedWords = { ...words };
            const blocked = new Set(deletedKanji);
            const copyTextbookWord = copyTextbookWords(updatedWords);
            const wordIds = new Set(source.cards.map((card) => copyTextbookWord(sharedWords[card.id])));
            for (const wordId of wordIds) {
                const { text } = updatedWords[wordId];
                if (!words[wordId]) {
                    for (const character of kanjiIn(text)) blocked.delete(character);
                }
                includeWordKanji(updatedKanji, text, blocked);
            }

            const copy: Collection = {
                id, name: source.name, kind: 'word',
                cards: [...wordIds].map((wordId) => ({ kind: 'word', id: wordId })),
            };
            return { words: updatedWords, kanji: updatedKanji, deletedKanji: [...blocked], collections: [...collections, copy] };
        }),
}));
