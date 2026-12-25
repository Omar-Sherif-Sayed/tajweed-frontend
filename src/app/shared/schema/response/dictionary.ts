import { DtoCredit } from './credit';

/** The kind of a book of the dictionary (`DictionaryCategory`). */
export type DictionaryCategory = 'LANGUAGE' | 'GHARIB' | 'TERMS' | 'TOPICS' | 'COLLOQUIAL';

/** A book of the dictionary (`DtoDictionary`). */
export interface DtoDictionary {
  /** Its code, used in the addresses. */
  readonly code: string;
  /** Its kind. */
  readonly category: DictionaryCategory;
  /** Its title. */
  readonly title: string;
  /** Its author. */
  readonly author: string;
  /** The Hijri year its author died. */
  readonly deathYearHijri: number;
  /** The printed edition. */
  readonly edition: string | null;
  /** That edition's publisher. */
  readonly publisher: string | null;
  /** The page of that edition. */
  readonly sourceUrl: string;
  /** How many entries it has. */
  readonly entryCount: number;
}

/** The books and the project their files come from (`DtoDictionaries`). */
export interface DtoDictionaries {
  /** The books, in order; empty until the server has them. */
  readonly dictionaries: readonly DtoDictionary[];
  /** The project, named wherever the texts are shown. */
  readonly credit: DtoCredit;
}

/** A place in a text to be tinted, in UTF-16 units (`DtoTextRange`). */
export interface DtoTextRange {
  /** Where it starts. */
  readonly start: number;
  /** Where it ends (not included). */
  readonly end: number;
}

/** An entry that answers a search (`DtoDictionaryHit`). */
export interface DtoDictionaryHit {
  /** The book's code. */
  readonly dictionary: string;
  /** The entry's number in the book. */
  readonly number: number;
  /** Its title. */
  readonly head: string;
  /** Its roots. */
  readonly roots: readonly string[];
  /** Whether its root was worked out and is not written in the book. */
  readonly rootInferred: boolean;
  /** The volume. */
  readonly volume: number;
  /** The page; none where the source does not give it. */
  readonly page: number | null;
  /** Where the search was found. */
  readonly match: 'ROOT' | 'HEAD' | 'TEXT' | 'WORDS';
  /** A part of its text. */
  readonly snippet: string;
  /** The places of the search in the snippet. */
  readonly marks: readonly DtoTextRange[];
  /** Whether text was left out before the snippet. */
  readonly cutBefore: boolean;
  /** Whether text was left out after it. */
  readonly cutAfter: boolean;
}

/** The answer to a search (`DtoDictionarySearch`). */
export interface DtoDictionarySearch {
  /** The results in the chosen books. */
  readonly total: number;
  /** The page given, from 0. */
  readonly page: number;
  /** Results a page. */
  readonly size: number;
  /** The results of every book, chosen or not. */
  readonly counts: readonly {
    /** The book's code. */
    readonly dictionary: string;
    /** Its results. */
    readonly count: number;
  }[];
  /** The page's results. */
  readonly results: readonly DtoDictionaryHit[];
}

/** An entry to go to (`DtoDictionaryLink`). */
export interface DtoDictionaryLink {
  /** The book's code. */
  readonly dictionary: string;
  /** The entry's number in the book. */
  readonly number: number;
  /** Its title. */
  readonly head: string;
}

/** One entry, whole (`DtoDictionaryEntry`). */
export interface DtoDictionaryEntry {
  /** Its book. */
  readonly dictionary: DtoDictionary;
  /** Its number in the book. */
  readonly number: number;
  /** Its title. */
  readonly head: string;
  /** Its roots. */
  readonly roots: readonly string[];
  /** Whether its root was worked out and is not written in the book. */
  readonly rootInferred: boolean;
  /** Whether it is a chapter's introduction and not a word. */
  readonly section: boolean;
  /** The volume. */
  readonly volume: number;
  /** The page; none where the source does not give it. */
  readonly page: number | null;
  /** The chapter. */
  readonly chapter: string;
  /** Its text, as the book has it. */
  readonly text: string;
  /** The places of the search it was opened from. */
  readonly marks: readonly DtoTextRange[];
  /** The entry before it. */
  readonly previous: DtoDictionaryLink | null;
  /** The entry after it. */
  readonly next: DtoDictionaryLink | null;
  /** The entries of its roots in every book, itself among them. */
  readonly sameRoot: readonly DtoDictionaryLink[];
}

/** The roots of a letter (`DtoDictionaryRoots`). */
export interface DtoDictionaryRoots {
  /** The first letter. */
  readonly letter: string;
  /** The roots, in alphabetical order. */
  readonly roots: readonly {
    /** The root. */
    readonly root: string;
    /** In how many of the books it is. */
    readonly dictionaries: number;
    /** Its first entry. */
    readonly first: DtoDictionaryLink;
  }[];
}
