import { DtoSurah } from '@shared/schema/response/quran';
import { indexMatches, IndexWords } from './index-search';

/**
 * A surah with only what the search reads.
 *
 * @param number              its number
 * @param nameAr              its Arabic name
 * @param nameTransliteration its transliterated name
 * @param nameEn              its English name
 * @returns the surah
 */
const surah = (number: number, nameAr: string, nameTransliteration: string, nameEn: string): DtoSurah =>
  ({ number, nameAr, nameTransliteration, nameEn }) as DtoSurah;

const SURAHS = [
  surah(2, 'البقرة', 'Al-Baqarah', 'The Cow'),
  surah(23, 'المؤمنون', 'Al-Muminun', 'The Believers'),
  surah(36, 'يس', 'Ya-Sin', 'Ya Sin'),
  surah(40, 'غافر', 'Ghafir', 'The Forgiver'),
];

const ARABIC: IndexWords = { surah: 'سورة', page: (n) => `الصفحة ${n}`, juz: (n) => `الجزء ${n}` };
const CHINESE: IndexWords = { surah: '章', page: (n) => `第 ${n} 页`, juz: (n) => `第 ${n} 卷` };

/**
 * The numbers of the surahs found.
 *
 * @param query what is typed
 * @returns their numbers, in order
 */
const numbers = (query: string): number[] => indexMatches(query, SURAHS, ARABIC).surahs.map((s) => s.number);

describe('indexMatches', () => {
  it('finds a surah by its Arabic, transliterated or English name, with or without «سورة»', () => {
    expect(numbers('بقره')).toEqual([2]);
    expect(numbers('سورة البقرة')).toEqual([2]);
    expect(numbers('baqarah')).toEqual([2]);
    expect(numbers('the cow')).toEqual([2]);
    expect(numbers('زيد')).toEqual([]);
  });

  it('gives the surah, the page and the juz of a bare number, from any keyboard', () => {
    for (const typed of ['23', '٢٣', '۲۳']) {
      const m = indexMatches(typed, SURAHS, ARABIC);
      expect([m.surahs[0].number, m.page, m.juz, m.words]).toEqual([23, 23, 23, false]);
    }
    expect(indexMatches('600', SURAHS, ARABIC)).toEqual({ surahs: [], page: 600, juz: null, words: false });
    expect(indexMatches('605', SURAHS, ARABIC)).toEqual({ surahs: [], page: null, juz: null, words: false });
  });

  it('takes a number with its word for that alone', () => {
    expect(indexMatches('صفحة ٥٠', SURAHS, ARABIC)).toEqual({ surahs: [], page: 50, juz: null, words: false });
    expect(indexMatches('الجزء 30', SURAHS, ARABIC)).toEqual({ surahs: [], page: null, juz: 30, words: false });
    expect(indexMatches('سورة 36', SURAHS, ARABIC)).toMatchObject({ page: null, juz: null, words: false });
    expect(numbers('سورة 36')).toEqual([36]);
    expect(indexMatches('第50页', SURAHS, CHINESE).page).toBe(50);
  });

  it('leaves an ayah and words to the search of the ayahs', () => {
    for (const typed of ['2:255', 'البقرة 255', 'الرحمن الرحيم']) {
      expect(indexMatches(typed, SURAHS, ARABIC)).toEqual({ surahs: [], page: null, juz: null, words: true });
    }
    expect(indexMatches('  ', SURAHS, ARABIC).words).toBe(false);
  });
});
