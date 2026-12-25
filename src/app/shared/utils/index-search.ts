import { DtoSearchHit, DtoSurah } from '@shared/schema/response/quran';
import { matchesSearch, searchKey } from './search-key';

/** The interface's words that may be typed beside a number: «سورة ٣٦», «صفحة ٥٠», «جزء ٣٠». */
export interface IndexWords {
  /** «Surah» alone. */
  readonly surah: string;
  /**
   * «Page n».
   *
   * @param n the page
   * @returns the text
   */
  page(n: number): string;
  /**
   * «Juz n».
   *
   * @param n the juz
   * @returns the text
   */
  juz(n: number): string;
}

/** What the index itself knows of a query, before the ayahs are searched. */
export interface IndexMatches {
  /** The surahs whose name or number it is, the exact name first. */
  readonly surahs: readonly DtoSurah[];
  /** The page of the mushaf it names, or `null`. */
  readonly page: number | null;
  /** The juz it names, or `null`. */
  readonly juz: number | null;
  /** Whether it may also be words of an ayah or an ayah's reference. */
  readonly words: boolean;
}

/** One word of a found ayah, and whether it matched. */
export interface HitWord {
  /** The word, as in the ayah's text. */
  readonly text: string;
  /** Whether it is tinted. */
  readonly matched: boolean;
}

/**
 * The words of a found ayah, each with whether it matched (an empty list of matches tints the whole ayah).
 *
 * @param hit the hit
 * @returns the words
 */
export function hitWords(hit: DtoSearchHit): HitWord[] {
  const all = hit.matchedWords.length === 0;
  return hit.ayah.text.split(' ').map((text, i) => ({ text, matched: all || hit.matchedWords.includes(i) }));
}

/**
 * Reads what is typed in the index: a surah's name in any of its spellings, a number — then the surah, the page and the
 * juz of that number — or a number with its word («صفحة ٥٠»), which is only that.
 *
 * @param query  what is typed, with the digits of any keyboard
 * @param surahs the 114 surahs
 * @param words  the interface's words
 * @returns what it names
 */
export function indexMatches(query: string, surahs: readonly DtoSurah[], words: IndexWords): IndexMatches {
  const key = searchKey(query);
  const n = Number(/^\D*(\d+)\D*$/.exec(key)?.[1] ?? 0);
  const bare = /^\d+$/.test(key);
  const none: IndexMatches = { surahs: [], page: null, juz: null, words: false };
  if (!key) {
    return none;
  }
  const tight = (text: string): string => searchKey(text).replace(/^ال/, '').replaceAll(' ', '');
  const page = n >= 1 && n <= 604 ? n : null;
  const juz = n >= 1 && n <= 30 ? n : null;
  if (n && !bare && tight(key) === tight(words.page(n))) {
    return { ...none, page };
  }
  if (n && !bare && tight(key) === tight(words.juz(n))) {
    return { ...none, juz };
  }
  const prefix = [searchKey('سورة'), searchKey(words.surah)].find((w) => key.startsWith(`${w} `));
  const name = prefix ? key.slice(prefix.length + 1) : key;
  if (/^\d+$/.test(name)) {
    const found = surahs.filter((s) => s.number === n);
    return prefix ? { ...none, surahs: found } : { surahs: found, page, juz, words: false };
  }
  const names = (s: DtoSurah): string[] => [s.nameAr, s.nameTransliteration, s.nameEn, s.nameMeaning ?? ''];
  const exact = (s: DtoSurah): boolean => names(s).some((x) => tight(x) === tight(name));
  const found = surahs.filter((s) => matchesSearch(names(s).join(' '), name));
  return { ...none, surahs: [...found.filter(exact), ...found.filter((s) => !exact(s))], words: true };
}
