import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';
import { BookKind } from '@shared/schema/response/book';
import { BookService } from '@shared/service/integration/book/book.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';
import { BookChaptersComponent } from '@component/books/book-chapters';
import { BookFoundComponent } from '@component/books/book-found';
import { BookOption, BookOptionsComponent } from '@component/books/book-options';
import { injectBookSearch } from '@component/books/book-search';
import { BookSourceComponent } from '@component/books/book-source';
import { booksBeside, booksOf, BOOK_SECTIONS, listedBook } from '@component/books/book-items';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';

/** The chapter of the duas themselves in «الدعاء من الكتاب والسنة». */
const DUAS_CHAPTER = 6;

/**
 * The duas (F23) and the ruqyah (F38): al-Qahtani's book, its chapters in its own order, and beside it al-Bayhaqi's
 * «الدعوات الكبير» and al-Tabarani's «الدعاء», or Ibn al-Qayyim's «الطب النبوي», with their chapters under their parts; one book or all (`?list=`; the
 * author, 2026-12-26: never one source). The duas open with their two parts — from the Quran, from the Sunnah (the author, 2026-11-20).
 * What is typed filters the chapters, then searches the texts of the book chosen, or of all (`?q=`). Under the list: each
 * book shown, its edition and its notice.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-dua-books',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink, TextFieldComponent, BookOptionsComponent, BookChaptersComponent, BookFoundComponent, BookSourceComponent],
  templateUrl: './dua-books.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DuaBooksComponent implements OnInit {
  /** al-Qahtani's book, the section's first one, from the route. */
  readonly book = input.required<'DUA_KITAB_SUNNAH' | 'RUQYAH_KITAB_SUNNAH'>();

  /** The book chosen (`?list=`): a name the section knows, `all`, or al-Qahtani's without it. */
  readonly list = input<string>();

  /** What the address asks to search. */
  readonly q = input<string>();

  /** Puts the book in the address. */
  private readonly router = inject(Router);

  /** The books. */
  private readonly bookService = inject(BookService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The section: its path and its title. */
  protected readonly section = computed(() => BOOK_SECTIONS[this.book()]);

  /** What the section's books hold. */
  private readonly kind = computed<BookKind>(() => (this.book() === 'DUA_KITAB_SUNNAH' ? 'DUA' : 'RUQYAH'));

  /** The chapter that holds the duas. */
  protected readonly duasChapter = DUAS_CHAPTER;

  /** The books with their chapters. */
  protected readonly books = injectQuery(() => ({
    queryKey: ['books', this.kind()],
    queryFn: () => this.bookService.getBooks(this.kind()),
    staleTime: 24 * 60 * 60 * 1000,
  }));

  /** al-Qahtani's book. */
  protected readonly first = computed(() => this.books.data()?.books.find((b) => b.source.code === this.book()));

  /** The books beside it, those the backend has. */
  private readonly others = computed(() => booksBeside(booksOf(this.book()), this.books.data()?.books));

  /** The book chosen, one of the books there are: empty for al-Qahtani's. */
  protected readonly chosen = computed(() => {
    const list = this.list() ?? '';
    return this.others().length && (list === 'all' || this.others().some((o) => o.list === list)) ? list : '';
  });

  /** The other books shown. */
  protected readonly shownOthers = computed(() => this.others().filter((o) => this.chosen() === 'all' || this.chosen() === o.list));

  /** The search in the texts. */
  protected readonly search = injectBookSearch(
    () => this.kind(),
    () => (this.chosen() === 'all' ? null : (listedBook(this.book(), this.chosen()) ?? this.book())),
  );

  /** al-Qahtani's chapters that answer what is typed. */
  protected readonly chapters = computed(() => (this.first()?.chapters ?? []).filter((c) => matchesSearch(c.title, this.search.query())));

  /** The books to choose from; none when al-Qahtani's is alone. */
  protected readonly options = computed<readonly BookOption[]>(() => {
    if (!this.others().length) {
      return [];
    }
    const one = this.search.count(this.book());
    const others = this.others().map((o) => ({ list: o.list, title: `${o.book.source.title} — ${o.book.source.author}`, found: this.search.count(o.book.source.code) }));
    return [
      { list: '', title: this.first()?.source.title ?? '', found: one },
      ...others,
      { list: 'all', title: '', found: one === null ? null : others.reduce((sum, o) => sum + (o.found ?? 0), one) },
    ];
  });

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Starts with the address's search. */
  ngOnInit(): void {
    this.search.start(this.q());
  }

  /**
   * Chooses the book shown and searched; the search stays.
   *
   * @param list its name in the address
   */
  protected choose(list: string): void {
    void this.router.navigate([], { queryParams: { list: list || null }, queryParamsHandling: 'merge' });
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
}
