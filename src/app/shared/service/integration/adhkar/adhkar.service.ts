import { inject, Injectable } from '@angular/core';
import { DtoAdhkarChapter, DtoAdhkarChapters, DtoAdhkarSearch, DtoAdhkarVirtues } from '@shared/schema/response/adhkar';
import { ApiClient } from '../api';

/**
 * The backend's `adhkar` area (F12, F29): «حصن المسلم» by Sa'id ibn Ali ibn Wahf al-Qahtani, as printed in its official
 * PDF, with sunnah.com beside it (the author's decision of 2026-12-07); and the search in the texts of every book of adhkar.
 */
@Injectable({ providedIn: 'root' })
export class AdhkarService {
  /** The backend. */
  private readonly api = inject(ApiClient);

  /**
   * The parts of the book.
   *
   * @returns the parts and the book's sources
   */
  getChapters(): Promise<DtoAdhkarChapters> {
    return this.api.get<DtoAdhkarChapters>('/v1/adhkar/chapters');
  }

  /**
   * One part with its adhkar.
   *
   * @param n -1 the preface, 0 «فضل الذكر», 1 – 132 a chapter
   * @returns the part
   */
  getChapter(n: number): Promise<DtoAdhkarChapter> {
    return this.api.get<DtoAdhkarChapter>(`/v1/adhkar/chapters/${n}`);
  }

  /**
   * Searches the texts of the books of adhkar.
   *
   * @param q words, with or without tashkeel
   * @param book the code of the book searched in, or `null` for all
   * @param page the page, from 0
   * @returns the page
   */
  search(q: string, book: string | null, page = 0): Promise<DtoAdhkarSearch> {
    const params = new URLSearchParams({ q, page: String(page), size: '10' });
    if (book) {
      params.set('book', book);
    }
    return this.api.get<DtoAdhkarSearch>(`/v1/adhkar/search?${params}`);
  }

  /**
   * The virtues the book states.
   *
   * @returns the virtues
   */
  getVirtues(): Promise<DtoAdhkarVirtues> {
    return this.api.get<DtoAdhkarVirtues>('/v1/adhkar/virtues');
  }
}
