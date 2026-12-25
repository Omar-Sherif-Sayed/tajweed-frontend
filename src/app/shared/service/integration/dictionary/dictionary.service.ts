import { inject, Injectable } from '@angular/core';
import { DtoDictionaries, DtoDictionaryEntry, DtoDictionaryRoots, DtoDictionarySearch } from '@shared/schema/response/dictionary';
import { ApiClient } from '../api';

/** The backend's `dictionaries` area (F52): the classical Arabic dictionaries, their texts as the books have them. */
@Injectable({ providedIn: 'root' })
export class DictionaryService {
  /** The backend. */
  private readonly api = inject(ApiClient);

  /**
   * The books.
   *
   * @returns the books and the project their files come from
   */
  getDictionaries(): Promise<DtoDictionaries> {
    return this.api.get<DtoDictionaries>('/v1/dictionaries');
  }

  /**
   * Searches the books.
   *
   * @param q a root, a word or a sentence
   * @param books the codes of the chosen books; none for all
   * @param page the page, from 0
   * @returns the results
   */
  search(q: string, books: readonly string[], page: number): Promise<DtoDictionarySearch> {
    const params = new URLSearchParams({ q, page: String(page) });
    if (books.length) {
      params.set('dictionaries', books.join(','));
    }
    return this.api.get<DtoDictionarySearch>(`/v1/dictionaries/search?${params}`);
  }

  /**
   * One entry, whole.
   *
   * @param book the book's code
   * @param number the entry's number
   * @param q the search it was opened from, or nothing
   * @returns the entry
   */
  getEntry(book: string, number: number, q: string): Promise<DtoDictionaryEntry> {
    const query = q ? `?${new URLSearchParams({ q })}` : '';
    return this.api.get<DtoDictionaryEntry>(`/v1/dictionaries/${encodeURIComponent(book)}/entries/${number}${query}`);
  }

  /**
   * The roots that begin with a letter.
   *
   * @param letter the letter
   * @returns the roots
   */
  getRoots(letter: string): Promise<DtoDictionaryRoots> {
    return this.api.get<DtoDictionaryRoots>(`/v1/dictionaries/roots?${new URLSearchParams({ letter })}`);
  }
}
