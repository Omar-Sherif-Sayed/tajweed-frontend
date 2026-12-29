import { DtoDuaBook } from '@shared/schema/response/dua';
import { DUA_SECTIONS } from '@component/duas/dua-items';
import { bookAnswer, libraryBook, placeLink, SHELVES } from './library';

/** A book with two chapters (placeholder words). */
const BOOK: DtoDuaBook = {
  source: { code: 'TADHKIRA', kind: 'KNOWLEDGE', title: 'كتاب', author: 'مؤلف', edition: '', sourceUrl: '', notice: '' },
  chapters: [
    { number: 1, title: 'باب أول', part: null, page: 1, itemCount: 0 },
    { number: 2, title: 'باب ثان', part: 'قسم', page: 2, itemCount: 0 },
  ],
  names: [],
};

describe('library', () => {
  it('holds every book read by chapters once, each with its own name in the address', () => {
    const codes = SHELVES.flatMap((s) => Object.values(s.books));
    expect([...codes].sort()).toEqual(Object.keys(DUA_SECTIONS).sort());
    const names = SHELVES.flatMap((s) => Object.keys(s.books));
    expect(new Set(names).size).toBe(names.length);
  });

  it('finds the book the address asks for', () => {
    expect(libraryBook('nawawi')).toBe('ADHKAR_NAWAWI');
    expect(libraryBook('toString')).toBeNull();
    expect(libraryBook(undefined)).toBeNull();
  });

  it('keeps a book for its own words, its chapters or its texts', () => {
    expect(bookAnswer(BOOK, 'مؤلف', null)).toEqual({ chapters: 0, texts: 0 });
    expect(bookAnswer(BOOK, 'قسم', 0)).toEqual({ chapters: 1, texts: 0 });
    expect(bookAnswer(BOOK, 'غير', 3)).toEqual({ chapters: 0, texts: 3 });
    expect(bookAnswer(BOOK, 'غير', 0)).toBeNull();
  });

  it('leads back to where the visitor stopped', () => {
    expect(placeLink({ book: 'ADHKAR_NAWAWI', chapter: 7, title: '', item: 12, at: 1 })).toEqual({ path: ['adhkar', 7], query: { list: 'nawawi', at: 12 } });
    expect(placeLink({ book: 'DUA_KITAB_SUNNAH', chapter: 2, title: '', item: null, at: 1 })).toEqual({ path: ['duas', 2], query: { list: null, at: null } });
    expect(placeLink({ book: 'bukhari', chapter: '1', title: '', item: null, at: 1 })).toEqual({ path: ['hadith', 'collections', 'bukhari', '1'], query: {} });
  });
});
