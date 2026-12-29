import { afterNextRender, computed, inject, Injectable, signal } from '@angular/core';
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

  /** A book → where the visitor stopped in it. */
  readonly places = signal<Readonly<Record<string, BookPlace>>>({});

  /** The books begun, the last read first. */
  readonly recent = computed<readonly PlacedBook[]>(() =>
    Object.entries(this.places())
      .map(([book, place]) => ({ ...place, book }))
      .sort((a, b) => b.at - a.at),
  );

  /** Reads what the device keeps. */
  constructor() {
    afterNextRender(() => this.places.set(this.read()));
  }

  /**
   * Remembers where the visitor stopped in a book.
   *
   * @param book the book: its code, or a hadith collection's name
   * @param place the place
   */
  keep(book: string, place: Omit<BookPlace, 'at'>): void {
    const next = { ...this.read(), [book]: { ...place, at: Date.now() } };
    this.places.set(next);
    this.store.write('books', next);
  }

  /**
   * What the device keeps.
   *
   * @returns the places
   */
  private read(): Readonly<Record<string, BookPlace>> {
    return this.store.read<Readonly<Record<string, BookPlace>>>('books', {});
  }
}
