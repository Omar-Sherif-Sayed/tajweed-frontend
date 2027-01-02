import { DtoBook, DtoBookItem } from '@shared/schema/response/book';
import { booksBeside, chapterParts, HISN, isSaid, listedBook, listOf, NAME_BOOKS, noticeOf, originOf, shownItems, shownNames } from './book-items';

/**
 * An item (placeholder words, not the book's).
 *
 * @param position its place
 * @param number its number, or `null`
 * @param text its text
 * @param change what differs from a plain item
 * @returns the item
 */
function item(position: number, number: number | null, text: string, change: Partial<DtoBookItem> = {}): DtoBookItem {
  return { position, number, heading: false, page: 1, body: { text, footnotes: [], quran: [] }, repeatCount: null, repeatText: null, ...change };
}

/** A passage of the Quran in an item's text (without its ayahs: the test needs only its presence). */
const PASSAGE = { occurrence: 1, surah: 1, surahName: 'الفاتحة', ayahFrom: 1, ayahTo: 1, ayahs: [] };

/** A paragraph, a dua of the Quran and two of the Sunnah. */
const ITEMS = [
  item(1, null, 'فقرة'),
  item(2, 1, '﴿أ﴾', { body: { text: '﴿أ﴾', footnotes: [], quran: [PASSAGE] } }),
  item(3, 2, '«كَلِمَةٌ أولى»'),
  item(4, 3, '«ثانية»'),
];

describe('dua items', () => {
  it('takes the book the address asks for, and only in its own section', () => {
    expect(listedBook('ASMA_SHARH', 'zajjaj')).toBe('ASMA_ZAJJAJ');
    expect(listedBook('ASMA_SHARH', 'khattabi')).toBe('ASMA_KHATTABI');
    expect(['', 'all', 'tirmidhi', 'toString', undefined].map((l) => listedBook('ASMA_SHARH', l))).toEqual(Array(5).fill(undefined));
    expect(listedBook('RUQYAH_KITAB_SUNNAH', 'zajjaj')).toBeUndefined();
    expect(listedBook('ADHKAR_NAWAWI', 'nawawi')).toBe('ADHKAR_NAWAWI');
    expect(listedBook('ADHKAR_NAWAWI', 'zajjaj')).toBeUndefined();
    expect(listedBook('RUQYAH_KITAB_SUNNAH', 'tibb')).toBe('TIBB_NABAWI');
    expect(listedBook('FADAIL_QURAN', 'ibnkathir')).toBe('FADAIL_QURAN');
    expect(listedBook('FADAIL_QURAN', 'nasai')).toBe('FADAIL_NASAI');
    expect(listedBook('FADAIL_QURAN', 'tibyan')).toBe('TIBYAN_NAWAWI');
    expect(listedBook('FADAIL_QURAN', 'nawawi')).toBeUndefined();
    expect(listedBook('BATH_NUSHUR', 'bath')).toBe('BATH_NUSHUR');
    expect(listedBook('BATH_NUSHUR', 'ahwal')).toBe('AHWAL_QUBUR');
    expect(['hisham', 'zad', 'qisas', 'khulafa'].map((l) => listedBook('BATH_NUSHUR', l))).toEqual(['SIRA_IBN_HISHAM', 'ZAD_MAAD', 'QISAS_ANBIYA', 'TARIKH_KHULAFA']);
    expect(['siwan', 'uyun', 'siyar', 'husn'].map((l) => listedBook('BATH_NUSHUR', l))).toEqual(['SIWAN_HIKMA', 'UYUN_ANBA', 'SIYAR_NUBALA', 'HUSN_MUHADARA']);
    expect(['jabr', 'manazir', 'nuzhat', 'buldan', 'tashrih'].map((l) => listedBook('BATH_NUSHUR', l))).toEqual(['JABR_KHWARIZMI', 'MANAZIR_HAYTHAM', 'NUZHAT_IDRISI', 'BULDAN_YAQUT', 'TASHRIH_NAFIS']);
    expect(listedBook('BATH_NUSHUR', 'jami')).toBe('JAMI_ULUM');
    expect(['kabair', 'itiqad', 'isaba', 'wahidi', 'lubab', 'madarij', 'shuab', 'shamail'].map((l) => listedBook('BATH_NUSHUR', l))).toEqual(['KABAIR_DHAHABI', 'ITIQAD_BAYHAQI', 'ISABA_IBN_HAJAR', 'ASBAB_WAHIDI', 'LUBAB_SUYUTI', 'MADARIJ_SALIKIN', 'SHUAB_IMAN', 'SHAMAIL_TIRMIDHI']);
    expect(listedBook('FADAIL_QURAN', 'hadi')).toBeUndefined();
    expect(listedBook('ADHKAR_NAWAWI', 'kalim')).toBe('KALIM_TAYYIB');
    expect(listedBook('ADHKAR_NAWAWI', 'yawm')).toBe('YAWM_NASAI');
    expect(listedBook('ADHKAR_NAWAWI', 'sunni')).toBe('YAWM_SUNNI');
    expect(listedBook('ADHKAR_NAWAWI', 'wabil')).toBe('WABIL_SAYYIB');
    expect(listedBook('ADHKAR_NAWAWI', 'nasai')).toBeUndefined();
    expect(listedBook('DUA_KITAB_SUNNAH', 'bayhaqi')).toBe('DAWAT_KABIR');
    expect(listedBook('DUA_KITAB_SUNNAH', 'tabarani')).toBe('DUA_TABARANI');
    expect(listedBook('DUA_KITAB_SUNNAH', 'kalim')).toBeUndefined();
  });

  it('knows a book beside a section’s first one by its name in the address, and shows only those the backend has', () => {
    expect(['TIBB_NABAWI', 'RUQYAH_KITAB_SUNNAH', HISN].map(listOf)).toEqual(['tibb', null, null]);
    const book = { source: { code: 'ASMA_KHATTABI' } } as DtoBook;
    expect(booksBeside(NAME_BOOKS, [book])).toEqual([{ list: 'khattabi', book }]);
    expect(booksBeside(NAME_BOOKS, undefined)).toEqual([]);
    expect(['JABR_KHWARIZMI', 'TIBB_NABAWI', 'RUQYAH_KITAB_SUNNAH'].map(noticeOf)).toEqual(['books.wikisource', 'names.openiti', 'book.notice']);
  });

  it('puts the chapters under their parts, and finds them by their title or their part’s', () => {
    const chapter = (number: number, title: string, part: string | null) => ({ number, title, part, page: 1, itemCount: 0 });
    const chapters = [chapter(1, 'أول', null), chapter(2, 'ثان', 'قسم أ'), chapter(3, 'ثالث', 'قسم أ'), chapter(4, 'رابع', 'قسم ب')];
    const numbers = (query: string) => chapterParts(chapters, query).map((p) => [p.title, ...p.chapters.map((c) => c.number)]);
    expect(numbers('')).toEqual([[null, 1], ['قسم أ', 2, 3], ['قسم ب', 4]]);
    expect(numbers('ثالث')).toEqual([['قسم أ', 3]]);
    expect(numbers('قسم')).toEqual([['قسم أ', 2, 3], ['قسم ب', 4]]);
    expect(numbers('خامس')).toEqual([]);
  });

  it('knows a dua of the Quran by its passage', () => {
    expect(ITEMS.slice(1).map(originOf)).toEqual(['quran', 'sunnah', 'sunnah']);
  });

  it('shows everything without a filter, and only the numbered duas with one', () => {
    expect(shownItems(ITEMS, 'all', ' ')).toHaveLength(4);
    expect(shownItems(ITEMS, 'quran', '').map((i) => i.number)).toEqual([1]);
    expect(shownItems(ITEMS, 'sunnah', '').map((i) => i.number)).toEqual([2, 3]);
  });

  it('finds a dua by a word without its tashkeel, and by its number in Arabic digits', () => {
    expect(shownItems(ITEMS, 'all', 'كلمة').map((i) => i.number)).toEqual([2]);
    expect(shownItems(ITEMS, 'all', '٣').map((i) => i.number)).toEqual([3]);
  });

  it('finds a Name by its letters without tashkeel, and by its number', () => {
    const names = [{ number: 1, name: 'أَوَّلٌ', chapter: 18 }, { number: 12, name: 'ثَانٍ', chapter: 24 }];
    expect(shownNames(names, '')).toHaveLength(2);
    expect(shownNames(names, 'اول').map((n) => n.number)).toEqual([1]);
    expect(shownNames(names, '١٢').map((n) => n.number)).toEqual([12]);
  });

  it('gives a card to words that are said, not to a point, a heading or a paragraph', () => {
    expect(isSaid(item(1, 1, '«أ»'))).toBe(true);
    expect(isSaid(item(1, null, 'بسم الله ﴿أ﴾'))).toBe(true);
    expect(isSaid(item(1, 1, 'نقطة: «أ»'))).toBe(false);
    expect(isSaid(item(1, 1, 'نقطة: ﴿أ﴾'))).toBe(false);
    expect(isSaid(item(1, 1, 'أ', { repeatCount: 7 }))).toBe(true);
    expect(isSaid(item(1, null, '«أ»', { heading: true }))).toBe(false);
  });
});
