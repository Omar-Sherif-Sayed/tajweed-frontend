import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { injectInfiniteQuery, injectQuery } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { ButtonComponent } from '@shared/component/general/button/button';
import { HadithBooksComponent } from './hadith-books';
import { HadithResultsComponent } from './hadith-results';
import { HadithSearchBoxComponent } from './hadith-search-box';

/**
 * Hadith (F13): the books of hadith first — the six, then the others — and under them HadeethEnc's encyclopedia, its
 * categories as a tree and the hadiths of a category (`/hadith?category=`). One box searches everything (`?q=`), and the
 * books, the encyclopedia and an opened category each have their own (the author, 2026-12-26). Every screen names
 * HadeethEnc and links to it (their condition of 2026-11-22); every scholar's ruling from Dorar comes later (waiting for
 * its key).
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-hadith-categories',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink, ButtonComponent, HadithBooksComponent, HadithResultsComponent, HadithSearchBoxComponent],
  templateUrl: './hadith-categories.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HadithCategoriesComponent {
  /** The category opened, from the URL (`?category=`). */
  readonly category = input<string>();

  /** The search, from the URL (`?q=`). */
  readonly q = input<string>();

  /** The results shown of a search in everything: `topics` for the encyclopedia's (`?show=`). */
  readonly show = input<string>();

  /** The collection chosen among the results (`?from=`). */
  readonly from = input<string>();

  /** The encyclopedia. */
  private readonly hadith = inject(HadithService);

  /** The interface language. */
  protected readonly settings = inject(SettingsService);

  /** The interface texts. */
  private readonly texts = inject(TranslateService);

  /** Puts the search in the address. */
  private readonly router = inject(Router);

  /** The search. */
  protected readonly query = computed(() => (this.q() ?? '').trim());

  /** The categories. */
  protected readonly categories = injectQuery(() => ({
    queryKey: ['hadith-categories', this.settings.preferences().lang],
    queryFn: () => this.hadith.getCategories(),
    staleTime: 60 * 60 * 1000,
  }));

  /** The category opened. */
  protected readonly openId = computed(() => {
    const n = Number(this.category());
    return Number.isInteger(n) && n > 0 ? n : null;
  });

  /** The hadiths of the category opened, page after page. */
  protected readonly hadiths = injectInfiniteQuery(() => ({
    queryKey: ['hadith-list', this.openId(), this.settings.preferences().lang],
    queryFn: ({ pageParam }) => this.hadith.getCategoryHadiths(this.openId()!, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => ((last.page + 1) * last.size < last.total ? last.page + 1 : undefined),
    enabled: this.openId() !== null,
  }));

  /** The category opened, with its title. */
  protected readonly open = computed(() => this.categories.data()?.categories.find((c) => c.id === this.openId()) ?? null);

  /** The categories under the one opened (or the top ones); one without a hadith is not offered, its page would be empty. */
  protected readonly children = computed(() =>
    (this.categories.data()?.categories ?? []).filter((c) => (c.parentId ?? null) === this.openId() && c.hadithCount > 0),
  );

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** What the page's box searches: everything, or the category opened. */
  protected readonly boxLabel = computed(() => {
    this.lang();
    const open = this.open();
    return String(open ? this.texts.instant('hadith.searchIn', { n: open.title }) : this.texts.instant('hadith.searchAll'));
  });

  /**
   * Searches everything, or the category opened.
   *
   * @param q what was typed; empty goes back to the page
   */
  protected search(q: string): void {
    const category = this.category() ?? null;
    void this.router.navigate(['/', this.lang(), 'hadith'], { queryParams: { category, q: q || null } });
  }

  /**
   * Searches the books of hadith.
   *
   * @param q what was typed
   */
  protected searchBooks(q: string): void {
    if (q) {
      void this.router.navigate(['/', this.lang(), 'hadith', 'collections'], { queryParams: { q } });
    }
  }

  /**
   * Searches the encyclopedia.
   *
   * @param q what was typed
   */
  protected searchTopics(q: string): void {
    if (q) {
      void this.router.navigate(['/', this.lang(), 'hadith'], { queryParams: { q, show: 'topics' } });
    }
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
