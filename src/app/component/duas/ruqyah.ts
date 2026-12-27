import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';
import { DuaService } from '@shared/service/integration/dua/dua.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';
import { BookChaptersComponent } from './book-chapters';
import { BookFoundComponent } from './book-found';
import { BookOption, BookOptionsComponent } from './book-options';
import { injectBookSearch } from './book-search';
import { BookSourceComponent } from './book-source';
import { booksBeside, RUQYAH_BOOKS } from './dua-items';

/** The code of al-Qahtani's book. */
const QAHTANI = 'RUQYAH_KITAB_SUNNAH';

/**
 * The ruqyah (F38): «العلاج بالرقى من الكتاب والسنة» by al-Qahtani, its chapters in its own order, and Ibn al-Qayyim's
 * «الطب النبوي» with its chapters under its parts; one book or both (`?list=`; the author, 2026-12-26: never one source).
 * What is typed filters the chapters, then searches the texts of the book chosen, or of both (`?q=`). Under the list: each
 * book shown, its edition and its notice.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-ruqyah',
  imports: [TranslatePipe, RouterLink, TextFieldComponent, BookOptionsComponent, BookChaptersComponent, BookFoundComponent, BookSourceComponent],
  templateUrl: './ruqyah.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RuqyahComponent implements OnInit {
  /** The book chosen (`?list=`): a name of {@link RUQYAH_BOOKS}, `all`, or al-Qahtani's without it. */
  readonly list = input<string>();

  /** What the address asks to search. */
  readonly q = input<string>();

  /** Puts the book in the address. */
  private readonly router = inject(Router);

  /** The books. */
  private readonly duas = inject(DuaService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The books with their chapters. */
  protected readonly books = injectQuery(() => ({
    queryKey: ['dua-books'],
    queryFn: () => this.duas.getBooks(),
    staleTime: 24 * 60 * 60 * 1000,
  }));

  /** al-Qahtani's book. */
  protected readonly first = computed(() => this.books.data()?.books.find((b) => b.source.code === QAHTANI));

  /** The books beside it, those the backend has. */
  private readonly others = computed(() => booksBeside(RUQYAH_BOOKS, this.books.data()?.books));

  /** The book chosen, one of the books there are: empty for al-Qahtani's. */
  protected readonly chosen = computed(() => {
    const list = this.list() ?? '';
    return this.others().length && (list === 'all' || this.others().some((o) => o.list === list)) ? list : '';
  });

  /** The other books shown. */
  protected readonly shownOthers = computed(() => this.others().filter((o) => this.chosen() === 'all' || this.chosen() === o.list));

  /** The search in the texts. */
  protected readonly search = injectBookSearch('RUQYAH', () => {
    const list = this.chosen();
    return list === 'all' ? null : (RUQYAH_BOOKS[list] ?? QAHTANI);
  });

  /** al-Qahtani's chapters that answer what is typed. */
  protected readonly chapters = computed(() => (this.first()?.chapters ?? []).filter((c) => matchesSearch(c.title, this.search.query())));

  /** The books to choose from; none when al-Qahtani's is alone. */
  protected readonly options = computed<readonly BookOption[]>(() => {
    if (!this.others().length) {
      return [];
    }
    const one = this.search.count(QAHTANI);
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
