import { inject, Injectable } from '@angular/core';
import { BookCode, BookKind, DtoBookChapter, DtoBookSearch, DtoBooks } from '@shared/schema/response/book';
import { ApiClient } from '../api';

/**
 * The backend's `books` area (F23, F38, F39): «الدعاء من الكتاب والسنة», «العلاج بالرقى من الكتاب والسنة» and «شرح أسماء الله
 * الحسنى في ضوء الكتاب والسنة» by Sa'id ibn Ali ibn Wahf al-Qahtani, as printed.
 */
@Injectable({ providedIn: 'root' })
export class BookService {
  /** The backend. */
  private readonly api = inject(ApiClient);

  /**
   * The books, each with its chapters. A section asks for its own kind: the list of every book is ten times heavier, and the page
   * carries what it asked for. A book can be added at any time: a copy kept by the browser is never shown unasked.
   *
   * @param kind the kind of the books, or `null` for every book (the library)
   * @returns the books
   */
  getBooks(kind: BookKind | null): Promise<DtoBooks> {
    return this.api.get<DtoBooks>(kind ? `/v1/books?kind=${kind}` : '/v1/books', 'no-cache');
  }

  /**
   * Searches the texts of the books of one kind, or of every book; «حصن المسلم» is among those of the adhkar.
   *
   * @param kind the kind of the books, or `null` for every book
   * @param q words, with or without tashkeel
   * @param book the code of the book searched in, or `null` for all of them
   * @param page the page, from 0
   * @param size how many on a page
   * @returns the page
   */
  search(kind: BookKind | null, q: string, book: string | null, page = 0, size = 10): Promise<DtoBookSearch> {
    const params = new URLSearchParams({ q, page: String(page), size: String(size) });
    if (kind) {
      params.set('kind', kind);
    }
    if (book) {
      params.set('book', book);
    }
    return this.api.get<DtoBookSearch>(`/v1/books/search?${params}`);
  }

  /**
   * One chapter with all it holds.
   *
   * @param book the book's code
   * @param n the chapter's place in the book, from 1
   * @returns the chapter
   */
  getChapter(book: BookCode, n: number): Promise<DtoBookChapter> {
    return this.api.get<DtoBookChapter>(`/v1/books/${book}/chapters/${n}`);
  }
}
