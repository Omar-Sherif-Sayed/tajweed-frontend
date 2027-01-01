import { DtoBookSource } from './book';
import { DtoBookText } from './text';

/** What one book reports of why an ayah was revealed (`DtoCauseBook`). */
export interface DtoCauseBook {
  /** The book. */
  readonly source: DtoBookSource;
  /** The place of its chapter on the surah. */
  readonly chapter: number;
  /** The chapter's title. */
  readonly chapterTitle: string;
  /** Its texts about the ayah, each whole, in the book's order. */
  readonly texts: readonly DtoBookText[];
}

/** Why an ayah was revealed, as the scholars' books report it (`DtoAyahCauses`). */
export interface DtoAyahCauses {
  /** The books that speak of it, in order; empty when none does. */
  readonly books: readonly DtoCauseBook[];
}
