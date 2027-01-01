import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { BookChaptersComponent } from '@component/books/book-chapters';
import { BookFoundComponent } from '@component/books/book-found';
import { BookOption, BookOptionsComponent } from '@component/books/book-options';
import { injectBookSearch } from '@component/books/book-search';
import { BookSourceComponent } from '@component/books/book-source';
import { ADHKAR_BOOKS, booksBeside, HISN } from '@component/books/book-items';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';
import { AdhkarService } from '@shared/service/integration/adhkar/adhkar.service';
import { BookService } from '@shared/service/integration/book/book.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';

/**
 * The adhkar (F12, design 3 — like the Hisn al-Muslim application, the author's choice of 2026-11-20): every chapter
 * of «حصن المسلم», «فضل الذكر» first, searchable; the book's two sources — its author's official site and sunnah.com
 * (the author, 2026-12-07) — and its notice under the list. Beside it, al-Nawawi's «الأذكار» with its chapters under its
 * parts, Ibn Taymiyyah's «الكلم الطيب», «عمل اليوم والليلة» of al-Nasa'i and of Ibn al-Sunni, and Ibn al-Qayyim's «الوابل الصيب»; one book or all (`?list=`; the author, 2026-12-26: never one source). What is typed filters the chapters, then
 * searches the texts of the book chosen, or of all; it stays in the address (`?q=`).
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-adhkar-index',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink, TextFieldComponent, BookOptionsComponent, BookChaptersComponent, BookFoundComponent, BookSourceComponent],
  templateUrl: './adhkar-index.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdhkarIndexComponent implements OnInit {
  /** The book chosen (`?list=`): a name of {@link ADHKAR_BOOKS}, `all`, or «حصن المسلم» without it. */
  readonly list = input<string>();

  /** What the address asks to search. */
  readonly q = input<string>();

  /** Puts the book in the address. */
  private readonly router = inject(Router);

  /** The other books. */
  private readonly bookService = inject(BookService);

  /** The adhkar. */
  private readonly adhkar = inject(AdhkarService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The book's parts. */
  protected readonly chapters = injectQuery(() => ({
    queryKey: ['adhkar-chapters'],
    queryFn: () => this.adhkar.getChapters(),
    staleTime: 24 * 60 * 60 * 1000,
  }));

  /** «فضل الذكر» and the 132 chapters, those matching the search (the preface is linked apart). */
  protected readonly shown = computed(() => {
    const q = this.search.query().trim();
    return (this.chapters.data()?.chapters ?? []).filter(
      (c) => c.number >= 0 && (!q || matchesSearch(c.title + ' ' + c.number, q)),
    );
  });

  /** The books of adhkar. */
  private readonly allBooks = injectQuery(() => ({
    queryKey: ['books', 'ADHKAR'],
    queryFn: () => this.bookService.getBooks('ADHKAR'),
    staleTime: 24 * 60 * 60 * 1000,
  }));

  /** The books of adhkar beside «حصن المسلم», those the backend has. */
  private readonly others = computed(() => booksBeside(ADHKAR_BOOKS, this.allBooks.data()?.books));

  /** The book chosen, one of the books there are: empty for «حصن المسلم». */
  protected readonly chosen = computed(() => {
    const list = this.list() ?? '';
    return this.others().length && (list === 'all' || this.others().some((o) => o.list === list)) ? list : '';
  });

  /** Whether «حصن المسلم» is shown. */
  protected readonly hisn = computed(() => !this.chosen() || this.chosen() === 'all');

  /** The other books shown. */
  protected readonly shownOthers = computed(() => this.others().filter((o) => this.chosen() === 'all' || this.chosen() === o.list));

  /** The search in the texts. */
  protected readonly search = injectBookSearch(() => 'ADHKAR', () => {
    const list = this.chosen();
    return list === 'all' ? null : (ADHKAR_BOOKS[list] ?? HISN);
  });

  /** The books to choose from, with what the search found in each; none when «حصن المسلم» is alone. */
  protected readonly options = computed<readonly BookOption[]>(() => {
    if (!this.others().length) {
      return [];
    }
    const one = this.search.count(HISN);
    const others = this.others().map((o) => ({ list: o.list, title: `${o.book.source.title} — ${o.book.source.author}`, found: this.search.count(o.book.source.code) }));
    return [
      { list: '', title: this.chapters.data()?.source.title ?? '', found: one },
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
