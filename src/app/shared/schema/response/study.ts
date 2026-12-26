import { DtoCredit } from './credit';

/** A word or phrase of an ayah and its meaning, both exactly as the book writes them (`DtoWordMeaning`). */
export interface DtoWordMeaning {
  /** The word or phrase; empty when the book gives a line without one. */
  readonly phrase: string;
  /** Its meaning. */
  readonly meaning: string;
  /** The number of its entry in the dictionary, or nothing when the book is not in the dictionary. */
  readonly entry: number | null;
}

/** What one book says of an ayah's words (`DtoMeaningBook`). */
export interface DtoMeaningBook {
  /** Its code; the same as in the dictionary when it is there. */
  readonly code: string;
  /** Its title. */
  readonly title: string;
  /** Its author, or nothing when the source names none. */
  readonly author: string | null;
  /** The version its source publishes, or nothing. */
  readonly version: string | null;
  /** Its source, named with its link wherever the meanings are shown. */
  readonly credit: DtoCredit;
  /** The meanings, in the book's order. */
  readonly meanings: readonly DtoWordMeaning[];
}

/** The meanings of an ayah's difficult words (`DtoAyahMeanings`). */
export interface DtoAyahMeanings {
  /** The books that explain a word of it, in order; empty when none does. */
  readonly books: readonly DtoMeaningBook[];
}
