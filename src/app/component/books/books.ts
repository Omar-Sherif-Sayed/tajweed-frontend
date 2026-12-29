import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { BookChaptersComponent } from '@component/duas/book-chapters';
import { BookFoundComponent } from '@component/duas/book-found';
import { BookOption, BookOptionsComponent } from '@component/duas/book-options';
import { injectBookSearch } from '@component/duas/book-search';
import { BookSourceComponent } from '@component/duas/book-source';
import { booksBeside, KNOWLEDGE_BOOKS } from '@component/duas/dua-items';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';
import { DuaService } from '@shared/service/integration/dua/dua.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';

/**
 * The books (F14): the whole books of the scholars, by the years their authors died in — first the five on death and the
 * hereafter (the author, 2026-12-29). Without a choice each book is one row with the number of its chapters; the book
 * chosen (`?list=`) shows its chapters. What is typed searches the book chosen, or all of them (`?q=`): the titles of the
 * chapters at once, then the texts.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-books',
  imports: [TranslatePipe, RouterLink, TextFieldComponent, BookOptionsComponent, BookChaptersComponent, BookFoundComponent, BookSourceComponent],
  templateUrl: './books.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BooksComponent implements OnInit {
  /** The book chosen (`?list=`), or all without it. */
  readonly list = input<string>();

  /** What the address asks to search. */
  readonly q = input<string>();

  /** Puts the book in the address. */
  private readonly router = inject(Router);

  /** The books. */
  private readonly duas = inject(DuaService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The books with their chapters. */
  protected readonly data = injectQuery(() => ({
    queryKey: ['dua-books'],
    queryFn: () => this.duas.getBooks(),
    staleTime: 24 * 60 * 60 * 1000,
  }));

  /** The books of knowledge the backend has. */
  protected readonly books = computed(() => booksBeside(KNOWLEDGE_BOOKS, this.data.data()?.books));

  /** The book chosen, one of those there are: empty for all. */
  protected readonly chosen = computed(() => {
    const list = this.list() ?? '';
    return this.books().some((b) => b.list === list) ? list : '';
  });

  /** The books whose chapters are shown. */
  protected readonly shown = computed(() => this.books().filter((b) => !this.chosen() || this.chosen() === b.list));

  /** The search in the texts. */
  protected readonly search = injectBookSearch(() => 'KNOWLEDGE', () => KNOWLEDGE_BOOKS[this.chosen()] ?? null);

  /** The books to choose from, with what the search found in each. */
  protected readonly options = computed<readonly BookOption[]>(() => [
    { list: '', title: '', found: null },
    ...this.books().map((b) => ({ list: b.list, title: `${b.book.source.title} — ${b.book.source.author}`, found: this.search.count(b.book.source.code) })),
  ]);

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
