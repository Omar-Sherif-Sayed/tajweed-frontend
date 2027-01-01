import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, PLATFORM_ID, untracked } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectInfiniteQuery, injectQuery } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { BookPlaceService } from '@shared/service/book-place.service';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { describePage } from '@shared/service/page-head.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { ButtonComponent } from '@shared/component/general/button/button';
import { HadithBooksComponent } from './hadith-books';
import { HadithCardComponent } from './hadith-card';
import { HadithResultsComponent } from './hadith-results';
import { HadithSearchBoxComponent } from './hadith-search-box';
import { HadithSourceComponent } from './hadith-source';
import { chosenTitle } from './hadith-titles';

/**
 * The books of hadith (F13), from sunnah.com and, after them, those of their own editions: the collections (`/hadith/collections`), the books of one
 * (`…/:name`), and the hadiths of a book (`…/:name/:book`), each drawn by `HadithCardComponent`. Each of the three has
 * its own search (`?q=`). Every screen names whose text it is.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-hadith-collections',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink, ButtonComponent, HadithBooksComponent, HadithCardComponent, HadithResultsComponent, HadithSearchBoxComponent, HadithSourceComponent],
  templateUrl: './hadith-collections.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HadithCollectionsComponent {
  /** The collection opened, from the URL. */
  readonly name = input<string>();

  /** The book opened, from the URL. */
  readonly book = input<string>();

  /** The search, from the URL (`?q=`). */
  readonly q = input<string>();

  /** The collection chosen among the results (`?from=`). */
  readonly from = input<string>();

  /** The backend's hadith area. */
  private readonly hadith = inject(HadithService);

  /** The interface language. */
  protected readonly settings = inject(SettingsService);

  /** Puts the search in the address. */
  private readonly router = inject(Router);

  /** Where the visitor stopped in the books. */
  private readonly places = inject(BookPlaceService);

  /** Whether the page runs in a browser. */
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** The search. */
  protected readonly query = computed(() => (this.q() ?? '').trim());

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The books of the collection opened (when no book is opened). */
  protected readonly books = injectQuery(() => ({
    queryKey: ['hadith-collection-books', this.name()],
    queryFn: () => this.hadith.getCollectionBooks(this.name()!),
    staleTime: 60 * 60 * 1000,
    enabled: !!this.name() && !this.book(),
  }));

  /** The hadiths of the book opened, page after page. */
  protected readonly hadiths = injectInfiniteQuery(() => ({
    queryKey: ['hadith-collection-hadiths', this.name(), this.book()],
    queryFn: ({ pageParam }) => this.hadith.getCollectionHadiths(this.name()!, this.book()!, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => ((last.page + 1) * last.size < last.total ? last.page + 1 : undefined),
    staleTime: 60 * 60 * 1000,
    enabled: !!this.name() && !!this.book(),
  }));

  /** The first page of the book opened (for its titles and credit). */
  protected readonly bookPage = computed(() => this.hadiths.data()?.pages[0] ?? null);

  /** Remembers the book opened as the place where the visitor stopped in its collection (F14). */
  constructor() {
    describePage({
      name: () => {
        const collection = this.bookPage()?.collection ?? this.books.data()?.collection;
        const book = this.bookPage()?.book;
        return collection
          ? [book && this.title(book.nameAr, book.nameEn), this.title(collection.titleAr, collection.titleEn)].filter(Boolean).join(' - ')
          : null;
      },
      error: () => this.books.error() ?? this.hadiths.error(),
    });
    effect(() => {
      const page = this.bookPage();
      if (this.browser && page) {
        const { number, nameAr, nameEn } = page.book;
        untracked(() => this.places.keep(page.collection.name, { chapter: number, title: this.title(nameAr, nameEn), item: null }));
      }
    });
  }

  /**
   * A title in the interface language: the Arabic one for Arabic, otherwise the English one; the other when missing.
   *
   * @param ar the Arabic title
   * @param en the English title
   * @returns the title to show
   */
  protected title(ar: string | null, en: string | null): string {
    return chosenTitle(ar, en, this.lang()).text;
  }

  /**
   * The language of the title {@link title} gives.
   *
   * @param ar the Arabic title
   * @param en the English title
   * @returns its language code
   */
  protected titleLang(ar: string | null, en: string | null): string {
    return chosenTitle(ar, en, this.lang()).lang;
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
   * Searches what is opened: every book of hadith, a collection, or one of its books.
   *
   * @param q what was typed; empty goes back to the list
   */
  protected search(q: string): void {
    void this.router.navigate([], { queryParams: { q: q || null } });
  }
}
