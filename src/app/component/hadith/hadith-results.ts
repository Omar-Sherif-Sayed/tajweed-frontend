import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectInfiniteQuery, injectQuery } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { ButtonComponent } from '@shared/component/general/button/button';
import { DtoHadithSearch } from '@shared/schema/response/hadith';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { SettingsService } from '@shared/service/settings.service';
import { FoundPiece, foundPieces } from '@shared/utils/highlight';
import { localNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';
import { HadithCardComponent } from './hadith-card';
import { ChosenTitle, chosenTitle } from './hadith-titles';

/** The results of each collection for a search. */
interface CountsOf {
  /** The search. */
  readonly q: string;
  /** Each collection's results, once they are here. */
  readonly counts: DtoHadithSearch['counts'] | null;
}

/** A collection to choose among a search's results. */
interface CountedBook {
  /** Its name. */
  readonly name: string;
  /** Its title. */
  readonly title: ChosenTitle;
  /** Its results. */
  readonly count: number;
}

/**
 * What a hadith search found: in the books of hadith (whole hadiths, and the books whose name answers), in the
 * encyclopedia (its categories and its hadiths), or in both, each behind its button. One collection, one of its books
 * or one category can be searched alone.
 */
@Component({
  selector: 'tj-hadith-results',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink, ButtonComponent, HadithCardComponent],
  templateUrl: './hadith-results.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HadithResultsComponent {
  /** The search. */
  readonly q = input.required<string>();

  /** The one collection searched in, or none for all. */
  readonly collection = input<string>();

  /** The one book of the collection searched in, or none for all. */
  readonly book = input<string>();

  /** The one category of the encyclopedia searched in, or none for all. */
  readonly category = input<number | null>(null);

  /** What is searched: the books, the encyclopedia, or both. */
  readonly scope = input<'books' | 'topics' | 'both'>('both');

  /** Of both, the one shown (`?show=topics`); the books otherwise. */
  readonly shown = input<string>();

  /** The collection chosen among the results (`?from=`). */
  readonly from = input<string>();

  /** The hadiths. */
  private readonly hadith = inject(HadithService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** Puts the choices in the address. */
  private readonly router = inject(Router);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Whether the books and the encyclopedia are both searched. */
  protected readonly both = computed(() => this.scope() === 'both');

  /** Whether the encyclopedia's results are shown. */
  protected readonly topics = computed(() => this.scope() === 'topics' || (this.both() && this.shown() === 'topics'));

  /** The collection searched in: the page's, or the chosen one. */
  private readonly searched = computed(() => this.collection() ?? this.from() ?? null);

  /** The books' results, page after page. */
  protected readonly books = injectInfiniteQuery(() => ({
    queryKey: ['hadith-search', this.q(), this.searched(), this.book() ?? null],
    queryFn: ({ pageParam }) => this.hadith.searchCollections(this.q(), this.searched(), this.book() ?? null, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => ((last.page + 1) * last.size < last.total ? last.page + 1 : undefined),
    staleTime: 60 * 60 * 1000,
    enabled: this.scope() !== 'topics',
  }));

  /** The encyclopedia's results, page after page. */
  protected readonly encyclopedia = injectInfiniteQuery(() => ({
    queryKey: ['hadith-topics-search', this.q(), this.category(), this.lang()],
    queryFn: ({ pageParam }) => this.hadith.searchEncyclopedia(this.q(), this.category(), pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => ((last.page + 1) * last.size < last.total ? last.page + 1 : undefined),
    staleTime: 60 * 60 * 1000,
    enabled: this.scope() !== 'books',
  }));

  /** The encyclopedia's categories, for those whose title answers the search. */
  private readonly tree = injectQuery(() => ({
    queryKey: ['hadith-categories', this.lang()],
    queryFn: () => this.hadith.getCategories(),
    staleTime: 60 * 60 * 1000,
    enabled: this.scope() !== 'books',
  }));

  /** The collections, for their titles. */
  private readonly collections = injectQuery(() => ({
    queryKey: ['hadith-collections'],
    queryFn: () => this.hadith.getCollections(),
    staleTime: 60 * 60 * 1000,
    enabled: !this.collection() && this.scope() !== 'topics',
  }));

  /** The first page of the books' results. */
  protected readonly first = computed(() => this.books.data()?.pages[0] ?? null);

  /** The first page of the encyclopedia's results. */
  protected readonly firstTopic = computed(() => this.encyclopedia.data()?.pages[0] ?? null);

  /** The categories whose title answers the search; not inside one category. */
  protected readonly categories = computed(() =>
    this.category() === null ? (this.tree.data()?.categories ?? []).filter((c) => c.hadithCount > 0 && matchesSearch(c.title, this.q())) : [],
  );

  /** The results of each collection, kept while another is chosen: they do not depend on the choice. */
  private readonly found = linkedSignal<CountsOf, DtoHadithSearch['counts']>({
    source: () => ({ q: this.q(), counts: this.first()?.counts ?? null }),
    computation: ({ q, counts }, before) => counts ?? (before?.source.q === q ? before.value : []),
  });

  /** The collections with results. */
  protected readonly counts = computed<readonly CountedBook[]>(() =>
    this.found().map(({ collection, count }) => {
      const c = this.collections.data()?.collections.find((x) => x.name === collection);
      return { name: collection, title: c ? this.title(c.titleAr, c.titleEn) : { text: collection, lang: 'en' }, count };
    }),
  );

  /** Whether a hadith shown is from a book that is not sunnah.com's, whose licence is then named. */
  protected readonly own = computed(() => (this.books.data()?.pages ?? []).some((p) => p.hits.some((h) => h.hadith.texts.some((t) => t.quran))));

  /** The results of all the collections together. */
  protected readonly allBooks = computed(() => this.found().reduce((sum, c) => sum + c.count, 0));

  /**
   * A title in the interface language.
   *
   * @param ar the Arabic title
   * @param en the English title
   * @returns the title and its language
   */
  protected title(ar: string | null, en: string | null): ChosenTitle {
    return chosenTitle(ar, en, this.lang());
  }

  /**
   * A title cut at the words found.
   *
   * @param text the title
   * @returns its pieces
   */
  protected pieces(text: string): readonly FoundPiece[] {
    return foundPieces(text, this.q());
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
   * Changes the address, which changes the results.
   *
   * @param queryParams what changes in it
   */
  protected go(queryParams: Record<string, string | null>): void {
    void this.router.navigate([], { queryParams, queryParamsHandling: 'merge' });
  }
}
