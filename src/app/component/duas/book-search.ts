import { computed, effect, inject, Signal, signal, WritableSignal } from '@angular/core';
import { Router } from '@angular/router';
import { CreateInfiniteQueryResult, InfiniteData, injectInfiniteQuery } from '@tanstack/angular-query-experimental';
import { DtoAdhkarSearch } from '@shared/schema/response/adhkar';
import { DuaBookKind } from '@shared/schema/response/dua';
import { DuaService } from '@shared/service/integration/dua/dua.service';

/** How long typing must rest before the texts are searched, in milliseconds. */
const REST = 300;

/** What a page of books searches in their texts. */
export interface BookSearch {
  /** What the visitor typed: it filters the chapters at once. */
  readonly query: WritableSignal<string>;
  /** What is searched in the texts: what was typed when the typing rested. */
  readonly searched: Signal<string>;
  /** The texts found, page after page. */
  readonly found: CreateInfiniteQueryResult<InfiniteData<DtoAdhkarSearch>>;
  /** The first page of the texts found, or `null`. */
  readonly first: Signal<DtoAdhkarSearch | null>;
  /**
   * How many texts of a book answer the search.
   *
   * @param code the book's code
   * @returns the number, or `null` without a search
   */
  count(code: string): number | null;
  /**
   * Starts with the address's search.
   *
   * @param q what the address asks to search
   */
  start(q: string | undefined): void;
}

/**
 * The search in the texts of the books of one section, or of the whole library (the author, 2026-12-26: a search in one book or in all). It starts
 * once the typing rests and stays in the address (`?q=`). Called where a component is created.
 *
 * @param kind the kind of the books, or `null` for every book
 * @param book the code of the book chosen, or `null` for all
 * @returns the search
 */
export function injectBookSearch(kind: () => DuaBookKind | null, book: () => string | null): BookSearch {
  const router = inject(Router);
  const duas = inject(DuaService);
  const query = signal('');
  const searched = signal('');
  const found = injectInfiniteQuery(() => ({
    queryKey: ['book-search', kind(), searched(), book()],
    queryFn: ({ pageParam }) => duas.search(kind(), searched(), book(), pageParam),
    initialPageParam: 0,
    getNextPageParam: (last: DtoAdhkarSearch) => ((last.page + 1) * last.size < last.total ? last.page + 1 : undefined),
    staleTime: 60 * 60 * 1000,
    enabled: searched().length > 0,
  }));
  const first = computed(() => found.data()?.pages[0] ?? null);
  effect((onCleanup) => {
    const typed = query().trim();
    if (typed === searched()) {
      return;
    }
    const rest = setTimeout(() => {
      searched.set(typed);
      // A chapter opened meanwhile goes first: writing the address now would cancel it.
      if (!router.currentNavigation()) {
        void router.navigate([], { queryParams: { q: typed || null }, queryParamsHandling: 'merge', replaceUrl: true });
      }
    }, REST);
    onCleanup(() => clearTimeout(rest));
  });
  return {
    query,
    searched: searched.asReadonly(),
    found,
    first,
    count: (code) => {
      const counts = searched() ? first()?.counts : undefined;
      return counts ? (counts.find((c) => c.book === code)?.count ?? 0) : null;
    },
    start: (q) => {
      query.set((q ?? '').trim());
      searched.set((q ?? '').trim());
    },
  };
}
