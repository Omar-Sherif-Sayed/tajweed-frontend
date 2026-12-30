import { DtoLifeBook, DtoLifeGroup, DtoLifeSummary } from '@shared/schema/response/life';
import { bookLink, honorific, minutes, stageChapters, timesNamed, wordsBetween } from './life-texts';

/**
 * A book of a scholar.
 *
 * @param kind what it is
 * @param code its code
 * @returns the book
 */
const book = (kind: DtoLifeBook['kind'], code: string): DtoLifeBook => ({ kind, code, titleAr: 'TEST' });

describe('the texts of the Lives', () => {
  it('never leave out the words said after a name', () => {
    expect(honorific('prophets', 'موسى')).toBe('عليه السلام');
    expect(honorific('prophets', 'محمد')).toBe('ﷺ');
    expect(honorific('companions', 'عمر بن الخطاب')).toBe('رضي الله عنه');
    expect(honorific('companions', 'عائشة بنت أبي بكر')).toBe('رضي الله عنها');
    expect(honorific('companions', 'الحسن والحسين')).toBe('رضي الله عنهما');
    expect(honorific('companions', 'عبد الله بن مسعود')).toBe('رضي الله عنه');
    expect(honorific('companions', 'عبد الله بن عمر')).toBe('رضي الله عنهما');
    expect(honorific('scholars', 'النووي')).toBe('رحمه الله');
    expect(honorific('scholars', 'بنو موسى')).toBe('رحمهم الله');
    expect(honorific('seerah', 'TEST')).toBe('');
  });

  it('open a book where it is read, and nothing for a book this version does not know', () => {
    expect(bookLink(book('COLLECTION', 'muslim'))).toEqual({ path: ['hadith', 'collections', 'muslim'], query: {} });
    expect(bookLink(book('TAFSIR', '16'))).toEqual({ path: ['quran', '1'], query: { tafsir: '16' } });
    expect(bookLink(book('BOOK', 'TADHKIRA'))).toEqual({ path: ['books'], query: { list: 'tadhkira' } });
    expect(bookLink(book('BOOK', 'NOT_A_BOOK'))).toBeNull();
  });

  it('take the words between two phrases as the text writes them, or none', () => {
    expect(wordsBetween('one TWO three four', 'TWO', 'three')).toBe('TWO three');
    expect(wordsBetween('one two', 'two', 'one')).toBe('');
    expect(wordsBetween('one two', 'three', 'two')).toBe('');
  });

  it('count the minutes, the times of a name and the chapters of a stage', () => {
    expect(minutes(20)).toBe(1);
    expect(minutes(1800)).toBe(10);
    expect(timesNamed({ surahs: [{ surah: 2, ayahs: 3 }, { surah: 3, ayahs: 4 }] } as unknown as DtoLifeSummary)).toBe(7);
    expect(stageChapters({ chapterFrom: 5, chapterTo: 9 } as DtoLifeGroup)).toBe(5);
    expect(stageChapters({ chapterFrom: null, chapterTo: null } as DtoLifeGroup)).toBe(0);
  });
});
