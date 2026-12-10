import type { Kanji, Word } from './model';

export const isKanji = (character: string) => /\p{Unified_Ideograph}/u.test(character);
export const kanjiIn = (text: string) => Array.from(text).filter(isKanji);

export const compoundReadingMarker = '（熟字訓）';

export function toHiragana(text: string) {
    return text.replace(/[ァ-ヶ]/g, (character) => String.fromCharCode(character.charCodeAt(0) - 0x60));
}

function normalizeSearch(value: string) {
    return toHiragana(value.normalize('NFKC').trim().toLowerCase()).replace(/ё/g, 'е');
}

function matchesSearch(query: string, values: (string | undefined)[]) {
    const search = normalizeSearch(query);
    return !search || values.some((value) => value && normalizeSearch(value).includes(search));
}

export function matchesWordSearch(word: Pick<Word, 'text' | 'kana' | 'translation'>, query: string) {
    return matchesSearch(query, [word.text, word.kana, word.translation]);
}

export function matchesKanjiSearch(kanji: Kanji, query: string) {
    return matchesSearch(query, [kanji.character, kanji.translation, kanji.on, kanji.kun]);
}
