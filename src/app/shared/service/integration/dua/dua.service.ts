import { inject, Injectable } from '@angular/core';
import { DtoDuaBooks, DtoDuaChapter, DuaBookCode } from '@shared/schema/response/dua';
import { ApiClient } from '../api';

/**
 * The backend's `duas` area (F23, F38, F39): «الدعاء من الكتاب والسنة», «العلاج بالرقى من الكتاب والسنة» and «شرح أسماء الله
 * الحسنى في ضوء الكتاب والسنة» by Sa'id ibn Ali ibn Wahf al-Qahtani, as printed.
 */
@Injectable({ providedIn: 'root' })
export class DuaService {
  /** The backend. */
  private readonly api = inject(ApiClient);

  /**
   * The books, each with its chapters.
   *
   * @returns the books
   */
  getBooks(): Promise<DtoDuaBooks> {
    return this.api.get<DtoDuaBooks>('/v1/duas/books');
  }

  /**
   * One chapter with all it holds.
   *
   * @param book the book's code
   * @param n the chapter's place in the book, from 1
   * @returns the chapter
   */
  getChapter(book: DuaBookCode, n: number): Promise<DtoDuaChapter> {
    return this.api.get<DtoDuaChapter>(`/v1/duas/books/${book}/chapters/${n}`);
  }
}
