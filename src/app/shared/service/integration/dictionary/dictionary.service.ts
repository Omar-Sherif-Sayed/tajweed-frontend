import { inject, Injectable } from '@angular/core';
import {
  DtoAyahRoots,
  DtoDictionaries,
  DtoDictionaryEntry,
  DtoDictionaryRoots,
  DtoDictionarySearch,
  DtoEntryAyahs,
} from '@shared/schema/response/dictionary';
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
   * @param size how many on a page
   * @returns the results
   */
  search(q: string, books: readonly string[], page: number, size = 20): Promise<DtoDictionarySearch> {
    const params = new URLSearchParams({ q, page: String(page), size: String(size) });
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
   * The words of an ayah whose root is in the dictionary.
   *
   * @param surah the surah
   * @param ayah the ayah
   * @returns the words and the source of the roots
   */
  getAyahRoots(surah: number, ayah: number): Promise<DtoAyahRoots> {
    return this.api.get<DtoAyahRoots>(`/v1/surahs/${surah}/ayahs/${ayah}/roots`);
  }

  /**
   * The ayahs that have a word of an entry's roots.
   *
   * @param book the book's code
   * @param number the entry's number
   * @param page the page, from 0
   * @returns the ayahs and the source of the roots
   */
  getEntryAyahs(book: string, number: number, page: number): Promise<DtoEntryAyahs> {
    return this.api.get<DtoEntryAyahs>(`/v1/dictionaries/${encodeURIComponent(book)}/entries/${number}/ayahs?page=${page}`);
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
