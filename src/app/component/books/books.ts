import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { BookChaptersComponent } from './book-chapters';
import { mapOf } from './book-figures';
import { BookFoundComponent } from './book-found';
import { BookMapsComponent } from './book-maps';
import { injectBookSearch } from './book-search';
import { BookSourceComponent } from './book-source';
import { BOOK_SECTIONS, HISN, listOf } from './book-items';
import { chosenTitle } from '@component/hadith/hadith-titles';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';
import { BookPlaceService, PlacedBook } from '@shared/service/book-place.service';
import { AdhkarService } from '@shared/service/integration/adhkar/adhkar.service';
import { BookService } from '@shared/service/integration/book/book.service';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { TafsirService } from '@shared/service/integration/tafsir/tafsir.service';
import { ReadingService } from '@shared/service/reading.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';
import { BookAnswer, bookAnswer, COMMENTARY_SHELF, HISN_SHELF, libraryBook, placeLink, PlaceLink, SHELVES } from './library';

/** How many of the books begun are offered at the top. */
const RECENT = 3;

/** An hour, in milliseconds. */
const HOUR = 60 * 60 * 1000;

/** A book on its shelf. */
interface ShelfBook {
  /** What tells it apart from the others. */
  readonly key: string;
  /** Its title. */
  readonly title: string;
  /** The title's language. */
  readonly titleLang: 'ar' | 'en';
  /** Its author, or `null` when its source gives none. */
  readonly author: string | null;
  /** Where it opens. */
  readonly link: PlaceLink;
  /** The text key of what it holds, or `null`. */
  readonly holds: string | null;
  /** How many it holds. */
  readonly count: number;
  /** What answers the search in it, or `null` without one. */
  readonly answer: BookAnswer | null;
}

/** The books of one subject. */
interface ShownShelf {
  /** The text key of the subject. */
  readonly title: string;
  /** Its books shown. */
  readonly books: readonly ShelfBook[];
}

/**
 * The library (F14): every book the application holds, on shelves by subject (the author, 2026-11-21 and 2026-12-29),
 * each opening where it is read: a tafsir in the reader, a collection of hadith among the hadiths, the others here with
 * their contents (`?list=`) and their chapters in their own section. What is typed searches the book opened, or all of
 * them (`?q=`): a shelf keeps the books that answer, then come the texts. The books begun stand first, each at the place
 * where the visitor stopped.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-books',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink, TextFieldComponent, BookChaptersComponent, BookFoundComponent, BookMapsComponent, BookSourceComponent],
  templateUrl: './books.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BooksComponent implements OnInit {
  /** The book opened (`?list=`), or the shelves without it. */
  readonly list = input<string>();

  /** What the address asks to search. */
  readonly q = input<string>();

  /** The books read chapter by chapter. */
  private readonly bookService = inject(BookService);

  /** «حصن المسلم». */
  private readonly adhkar = inject(AdhkarService);

  /** The collections of hadith. */
  private readonly hadith = inject(HadithService);

  /** The tafsirs. */
  private readonly tafsir = inject(TafsirService);

  /** The ayah the visitor stopped at: a tafsir opens there. */
  private readonly reading = inject(ReadingService);

  /** Where the visitor stopped in the books. */
  private readonly places = inject(BookPlaceService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The books with their chapters. */
  protected readonly data = injectQuery(() => ({
    queryKey: ['books', null],
    queryFn: () => this.bookService.getBooks(null),
    staleTime: 24 * HOUR,
  }));

  /** The chapters of «حصن المسلم». */
  private readonly hisn = injectQuery(() => ({
    queryKey: ['adhkar-chapters'],
    queryFn: () => this.adhkar.getChapters(),
    staleTime: 24 * HOUR,
  }));

  /** The collections of hadith. */
  private readonly collections = injectQuery(() => ({
    queryKey: ['hadith-collections'],
    queryFn: () => this.hadith.getCollections(),
    staleTime: HOUR,
  }));

  /** The tafsirs. */
  private readonly tafsirs = injectQuery(() => ({
    queryKey: ['tafsirs'],
    queryFn: () => this.tafsir.getTafsirs(),
    staleTime: 24 * HOUR,
  }));

  /** The book opened, or `null` for the shelves. */
  protected readonly chosen = computed(() => {
    const code = libraryBook(this.list());
    return code ? (this.data.data()?.books.find((b) => b.source.code === code) ?? null) : null;
  });

  /** The path of the section the opened book's chapters are read in. */
  protected readonly path = computed(() => {
    const book = this.chosen();
    return book ? BOOK_SECTIONS[book.source.code].path : '';
  });

  /** What that section calls the opened book in its addresses (`?list=`). */
  protected readonly listed = computed(() => listOf(this.chosen()?.source.code ?? ''));

  /** How many chapters of the opened book have a map. */
  protected readonly nMaps = computed(() => {
    const book = this.chosen();
    return book ? book.chapters.filter((c) => mapOf(book.source.code, c.number)).length : 0;
  });

  /** The search in the texts. */
  protected readonly search = injectBookSearch(() => null, () => libraryBook(this.list()));

  /** What the visitor typed. */
  protected readonly typed = computed(() => this.search.query().trim());

  /** The shelves with their books: those that answer what is typed. */
  protected readonly shelves = computed<readonly ShownShelf[]>(() => {
    const [reading, ...others] = SHELVES.map((s) => this.shelf(s.title, s.books));
    return [
      { title: 'feature.f5', books: this.tafsirBooks() },
      reading,
      { title: 'hadith.tabCollections', books: this.hadithBooks() },
      ...others,
    ].filter((s) => s.books.length > 0);
  });

  /** The books begun: of the opened book its own, on the shelves the last ones read. */
  protected readonly begun = computed(() => {
    const opened = this.chosen()?.source.code;
    return this.places
      .recent()
      .filter((p) => !opened || p.book === opened)
      .flatMap((p) => {
        const title = this.bookTitle(p);
        return title ? [{ ...p, name: title, link: placeLink(p) }] : [];
      })
      .slice(0, RECENT);
  });

  /** Starts with the address's search. */
  ngOnInit(): void {
    this.search.start(this.q());
  }

  /**
   * A number in the interface language.
   *
   * @param n the number
   * @returns the number, formatted
   */
  protected num(n: number): string {
    return localNumber(n, this.lang());
  }

  /**
   * The title of a book begun.
   *
   * @param place the place in it
   * @returns the title, or `null` when the backend has no such book
   */
  private bookTitle(place: PlacedBook): string | null {
    const book = this.data.data()?.books.find((b) => b.source.code === place.book);
    if (book) {
      return `${book.source.title} — ${book.source.author}`;
    }
    const collection = this.collections.data()?.collections.find((c) => c.name === place.book);
    return collection ? chosenTitle(collection.titleAr, collection.titleEn, this.lang()).text : null;
  }

  /**
   * A shelf of books read chapter by chapter.
   *
   * @param title the text key of its subject
   * @param books its books by their name in the address
   * @returns those the backend has and that answer what is typed
   */
  private shelf(title: string, books: Readonly<Record<string, string>>): ShownShelf {
    const typed = this.typed();
    const held = this.data.data()?.books ?? [];
    const shown = Object.entries(books).flatMap(([list, code]): ShelfBook[] => {
      const book = held.find((b) => b.source.code === code);
      const answer = book && typed ? bookAnswer(book, typed, this.search.count(code)) : null;
      if (!book || (typed && !answer)) {
        return [];
      }
      const { source } = book;
      return [{ key: code, title: source.title, titleLang: 'ar', author: source.author, link: { path: ['books'], query: { list, q: typed || null } }, holds: 'books.nChapters', count: book.chapters.length, answer }];
    });
    const beside = title === HISN_SHELF ? this.hisnBook() : title === COMMENTARY_SHELF ? this.commentaries() : [];
    return { title, books: [...shown, ...beside] };
  }

  /**
   * The commentaries on the collections of hadith, each opening the collection it is read under.
   *
   * @returns those whose title or author answers what is typed
   */
  private commentaries(): readonly ShelfBook[] {
    return (this.collections.data()?.commentaries ?? [])
      .filter((c) => matchesSearch(`${c.title} ${c.author}`, this.typed()))
      .map((c) => ({ key: c.code, title: c.title, titleLang: 'ar', author: c.author, link: { path: ['hadith', 'collections', c.collection], query: {} }, holds: 'topics.nHadiths', count: c.hadiths, answer: null }));
  }

  /**
   * «حصن المسلم», which opens in its own section.
   *
   * @returns the book, or nothing when it is not read or does not answer what is typed
   */
  private hisnBook(): readonly ShelfBook[] {
    const typed = this.typed();
    const book = this.hisn.data();
    if (!book) {
      return [];
    }
    const parts = book.chapters.filter((c) => c.number > 0);
    const chapters = parts.filter((c) => matchesSearch(`${c.title} ${c.number}`, typed)).length;
    const texts = this.search.count(HISN) ?? 0;
    if (typed && !chapters && !texts && !matchesSearch(`${book.source.title} ${book.source.author}`, typed)) {
      return [];
    }
    return [{ key: HISN, title: book.source.title, titleLang: 'ar', author: book.source.author, link: { path: ['adhkar'], query: { q: typed || null } }, holds: 'books.nChapters', count: parts.length, answer: typed ? { chapters, texts } : null }];
  }

  /**
   * The tafsirs, each opening at the ayah the visitor stopped at.
   *
   * @returns those whose name answers what is typed
   */
  private tafsirBooks(): readonly ShelfBook[] {
    const at = this.reading.position();
    return (this.tafsirs.data()?.tafsirs ?? [])
      .filter((t) => matchesSearch(t.nameAr, this.typed()))
      .map((t) => ({ key: `tafsir-${t.id}`, title: t.nameAr, titleLang: 'ar', author: null, link: { path: ['quran', at?.surah ?? 1], query: { ayah: at?.ayah ?? 1, tafsir: t.id } }, holds: null, count: 0, answer: null }));
  }

  /**
   * The collections of hadith, in their source's order.
   *
   * @returns those whose title answers what is typed
   */
  private hadithBooks(): readonly ShelfBook[] {
    return (this.collections.data()?.collections ?? [])
      .filter((c) => matchesSearch(`${c.titleAr ?? ''} ${c.titleEn ?? ''}`, this.typed()))
      .map((c) => {
        const title = chosenTitle(c.titleAr, c.titleEn, this.lang());
        return { key: `hadith-${c.name}`, title: title.text, titleLang: title.lang, author: c.edition?.author ?? null, link: { path: ['hadith', 'collections', c.name], query: {} }, holds: 'topics.nHadiths', count: c.hadithCount, answer: null };
      });
  }
}
