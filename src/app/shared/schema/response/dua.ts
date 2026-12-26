import { DtoAdhkarText } from '@shared/schema/response/adhkar';

/** The books of duas and ruqyah by their code in the backend's addresses. */
export type DuaBookCode = 'DUA_KITAB_SUNNAH' | 'RUQYAH_KITAB_SUNNAH';

/** The printed book a text comes from (`DtoDuaSource`) — shown with every answer. */
export interface DtoDuaSource {
  /** The book's code. */
  readonly code: DuaBookCode;
  /** What it holds. */
  readonly kind: 'DUA' | 'RUQYAH';
  /** Its title. */
  readonly title: string;
  /** Its author. */
  readonly author: string;
  /** The printed edition its text and page numbers follow. */
  readonly edition: string;
  /** Where that edition can be read. */
  readonly sourceUrl: string;
  /** What the author's own notice allows. */
  readonly notice: string;
}

/** A chapter in the list of its book (`DtoDuaChapterSummary`). */
export interface DtoDuaChapterSummary {
  /** Its place in the book, from 1. */
  readonly number: number;
  /** Its title as printed. */
  readonly title: string;
  /** Its first page in the printed edition. */
  readonly page: number;
  /** How many numbered duas or points it holds. */
  readonly itemCount: number;
}

/** A book with the list of its chapters (`DtoDuaBook`). */
export interface DtoDuaBook {
  /** The book. */
  readonly source: DtoDuaSource;
  /** Its chapters, in order. */
  readonly chapters: readonly DtoDuaChapterSummary[];
}

/** The books (`DtoDuaBooks`). */
export interface DtoDuaBooks {
  /** The books, in order. */
  readonly books: readonly DtoDuaBook[];
}

/** A dua, a numbered point, a paragraph between them or a heading (`DtoDuaItem`). */
export interface DtoDuaItem {
  /** Its place in the chapter, from 1. */
  readonly position: number;
  /** The book's own number, or `null` for a paragraph or a heading. */
  readonly number: number | null;
  /** Whether it is a heading of the book inside the chapter. */
  readonly heading: boolean;
  /** Its page in the printed edition. */
  readonly page: number;
  /** Its text with its footnotes and Quran passages. */
  readonly body: DtoAdhkarText;
  /** How many times it is said, or `null` when the book gives no single count. */
  readonly repeatCount: number | null;
  /** The book's own words for that count. */
  readonly repeatText: string | null;
}

/** One chapter with all it holds (`DtoDuaChapter`). */
export interface DtoDuaChapter {
  /** Its place in the book. */
  readonly number: number;
  /** Its title. */
  readonly title: string;
  /** Its first page. */
  readonly page: number;
  /** Its own text when it is prose, or the footnote of its title, or `null`. */
  readonly intro: DtoAdhkarText | null;
  /** Its duas, points, paragraphs and headings, in order. */
  readonly items: readonly DtoDuaItem[];
  /** The chapter before, or `null`. */
  readonly previous: number | null;
  /** The chapter after, or `null`. */
  readonly next: number | null;
  /** The book. */
  readonly source: DtoDuaSource;
}
