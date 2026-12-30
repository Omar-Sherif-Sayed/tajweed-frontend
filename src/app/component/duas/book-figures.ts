import { DuaBookCode } from '@shared/schema/response/dua';

/** A figure cut from the scanned pages of a book's edition: black ink on a clear ground, turned light at night. */
export interface BookFigure {
  /** Its file, from the site's root. */
  readonly src: string;
  /** Its width in the file, in pixels: twice what is shown. */
  readonly width: number;
  /** Its height in the file, in pixels. */
  readonly height: number;
}

/** The figures of the books that have them, by the chapter and the text each one follows (`chapter/text`). */
const FIGURES: Readonly<Partial<Record<DuaBookCode, Readonly<Record<string, BookFigure>>>>> = {
  // The printing of London, 1830 - 1831 (out of copyright); a file is named after its page.
  JABR_KHWARIZMI: {
    '2/19': { src: 'figures/jabr/p10.png', width: 316, height: 291 },
    '2/20': { src: 'figures/jabr/p11.png', width: 283, height: 289 },
    '2/25': { src: 'figures/jabr/p13.png', width: 625, height: 353 },
    '2/26': { src: 'figures/jabr/p15.png', width: 398, height: 395 },
    '4/18': { src: 'figures/jabr/p23.png', width: 438, height: 322 },
    '4/19': { src: 'figures/jabr/p24.png', width: 650, height: 286 },
    '8/20': { src: 'figures/jabr/p54.png', width: 355, height: 358 },
    '8/22': { src: 'figures/jabr/p55.png', width: 290, height: 287 },
    '8/23': { src: 'figures/jabr/p56a.png', width: 304, height: 217 },
    '8/24': { src: 'figures/jabr/p56b.png', width: 195, height: 268 },
    '8/26': { src: 'figures/jabr/p57.png', width: 527, height: 157 },
    '8/32': { src: 'figures/jabr/p58.png', width: 274, height: 214 },
    '8/33': { src: 'figures/jabr/p59.png', width: 271, height: 259 },
    '8/34': { src: 'figures/jabr/p61a.png', width: 237, height: 220 },
    '8/35': { src: 'figures/jabr/p61b.png', width: 328, height: 163 },
    '8/36': { src: 'figures/jabr/p62.png', width: 210, height: 210 },
    '8/37': { src: 'figures/jabr/p63.png', width: 195, height: 345 },
    '8/39': { src: 'figures/jabr/p64.png', width: 375, height: 293 },
  },
};

/**
 * The figure that follows a text of a book.
 *
 * @param book the book's code
 * @param chapter the chapter's place in the book
 * @param item the text's place in the chapter
 * @returns the figure, or `null` when the text has none
 */
export function figureOf(book: DuaBookCode, chapter: number, item: number): BookFigure | null {
  return FIGURES[book]?.[`${chapter}/${item}`] ?? null;
}
