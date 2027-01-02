import { computed, inject, Injectable, Signal } from '@angular/core';
import { LocalStore } from './local-store';

/** Where the visitor stopped in a book. */
export interface BookPlace {
  /** The chapter as its address names it. */
  readonly chapter: number | string;
  /** The chapter's title. */
  readonly title: string;
  /** The place in the chapter of the text at the top of the screen, or `null` at its beginning. */
  readonly item: number | null;
  /** When it was read, in milliseconds. */
  readonly at: number;
}

/** A place with its book. */
export interface PlacedBook extends BookPlace {
  /** The book: its code, or a hadith collection's name. */
  readonly book: string;
}

/**
 * Where the visitor stopped in each book of the library (F14), kept on the device only (AGENTS.md §2). The places are
 * read after the first drawing, so that the page drawn by the server and the browser's first one are the same.
 */
@Injectable({ providedIn: 'root' })
export class BookPlaceService {
  /** The browser's storage. */
  private readonly store = inject(LocalStore);

  /** The places, as the device keeps them. */
  private readonly kept = this.store.list('books', {}, true);

  /** A book → where the visitor stopped in it. */
  readonly places: Signal<Readonly<Record<string, BookPlace>>> = this.kept.value;

  /** The books begun, the last read first. */
  readonly recent = computed<readonly PlacedBook[]>(() =>
    Object.entries(this.places())
      .map(([book, place]) => ({ ...place, book }))
      .sort((a, b) => b.at - a.at),
  );

  /**
   * Remembers where the visitor stopped in a book.
   *
   * @param book the book: its code, or a hadith collection's name
   * @param place the place
   */
  keep(book: string, place: Omit<BookPlace, 'at'>): void {
    this.kept.update((now) => ({ ...now, [book]: { ...place, at: Date.now() } }));
  }
}
