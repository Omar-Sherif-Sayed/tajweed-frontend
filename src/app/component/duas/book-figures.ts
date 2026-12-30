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

/** A map drawn in an old copy of a book, in its colours by day and by night. */
export interface BookMap extends BookFigure {
  /** The manuscript it is from: its library and its number there. */
  readonly manuscript: string;
}

/** The copy that holds the first three climates of the seven, each part with its map: the picture is in the public domain at Wikimedia Commons. */
const OXFORD = 'Bodleian Library, Oxford, MS. Greaves 42';

/** The oldest copy: the map of the world at its beginning, from the same place. */
const PARIS = 'gallica.bnf.fr / BnF, Arabe 2221';

/** The parts of «نزهة المشتاق» whose map is here, by the chapter. Each stands by what its margin says («الجزء الثامن من الإقليم الأول»), and the file is named after it. */
const MAPS: Readonly<Partial<Record<DuaBookCode, Readonly<Record<number, BookMap>>>>> = {
  NUZHAT_IDRISI: {
    1: { src: 'figures/nuzhat/world.webp', width: 871, height: 899, manuscript: PARIS },
    2: { src: 'figures/nuzhat/1-1.webp', width: 879, height: 601, manuscript: OXFORD },
    3: { src: 'figures/nuzhat/1-2.webp', width: 879, height: 585, manuscript: OXFORD },
    4: { src: 'figures/nuzhat/1-3.webp', width: 879, height: 584, manuscript: OXFORD },
    5: { src: 'figures/nuzhat/1-4.webp', width: 878, height: 582, manuscript: OXFORD },
    6: { src: 'figures/nuzhat/1-5.webp', width: 879, height: 583, manuscript: OXFORD },
    7: { src: 'figures/nuzhat/1-6.webp', width: 878, height: 583, manuscript: OXFORD },
    8: { src: 'figures/nuzhat/1-7.webp', width: 877, height: 582, manuscript: OXFORD },
    9: { src: 'figures/nuzhat/1-8.webp', width: 876, height: 581, manuscript: OXFORD },
    10: { src: 'figures/nuzhat/1-9.webp', width: 876, height: 583, manuscript: OXFORD },
    11: { src: 'figures/nuzhat/1-10.webp', width: 866, height: 579, manuscript: OXFORD },
    12: { src: 'figures/nuzhat/2-1.webp', width: 867, height: 578, manuscript: OXFORD },
    13: { src: 'figures/nuzhat/2-2.webp', width: 864, height: 577, manuscript: OXFORD },
    14: { src: 'figures/nuzhat/2-3.webp', width: 863, height: 576, manuscript: OXFORD },
    15: { src: 'figures/nuzhat/2-4.webp', width: 861, height: 574, manuscript: OXFORD },
    16: { src: 'figures/nuzhat/2-5.webp', width: 863, height: 575, manuscript: OXFORD },
    17: { src: 'figures/nuzhat/2-6.webp', width: 872, height: 573, manuscript: OXFORD },
    18: { src: 'figures/nuzhat/2-7.webp', width: 858, height: 573, manuscript: OXFORD },
    19: { src: 'figures/nuzhat/2-8.webp', width: 855, height: 572, manuscript: OXFORD },
    20: { src: 'figures/nuzhat/2-9.webp', width: 855, height: 573, manuscript: OXFORD },
    21: { src: 'figures/nuzhat/2-10.webp', width: 853, height: 572, manuscript: OXFORD },
    22: { src: 'figures/nuzhat/3-1.webp', width: 851, height: 572, manuscript: OXFORD },
    23: { src: 'figures/nuzhat/3-2.webp', width: 849, height: 572, manuscript: OXFORD },
    24: { src: 'figures/nuzhat/3-3.webp', width: 853, height: 573, manuscript: OXFORD },
    25: { src: 'figures/nuzhat/3-4.webp', width: 853, height: 575, manuscript: OXFORD },
    26: { src: 'figures/nuzhat/3-5.webp', width: 841, height: 574, manuscript: OXFORD },
    27: { src: 'figures/nuzhat/3-6.webp', width: 860, height: 577, manuscript: OXFORD },
    28: { src: 'figures/nuzhat/3-7.webp', width: 866, height: 580, manuscript: OXFORD },
    29: { src: 'figures/nuzhat/3-8.webp', width: 873, height: 583, manuscript: OXFORD },
    30: { src: 'figures/nuzhat/3-9.webp', width: 881, height: 584, manuscript: OXFORD },
    31: { src: 'figures/nuzhat/3-10.webp', width: 810, height: 582, manuscript: OXFORD },
  },
};

/**
 * The map at the head of a chapter.
 *
 * @param book the book's code
 * @param chapter the chapter's place in the book
 * @returns the map, its size as it is shown, or `null` when none is known
 */
export function mapOf(book: DuaBookCode, chapter: number): BookMap | null {
  return MAPS[book]?.[chapter] ?? null;
}
