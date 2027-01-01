import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectInfiniteQuery, injectQuery, keepPreviousData } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { ButtonComponent } from '@shared/component/general/button/button';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';
import { LocalDigitsPipe } from '@shared/pipes/local-digits.pipe';
import { DictionaryCategory, DtoDictionaryHit, DtoDictionarySearch } from '@shared/schema/response/dictionary';
import { DictionaryService } from '@shared/service/integration/dictionary/dictionary.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { TextPiece, textPieces } from '@shared/utils/text-pieces';

/** The letters a root can begin with, in order; the hamza is written «أ», as in the books' root lists. */
const LETTERS = [...'أبتثجحخدذرزسشصضطظعغفقكلمنهوي'];

/** Where a search was found, as a text key. */
const FOUND_IN: Record<DtoDictionaryHit['match'], string> = {
  ROOT: 'dictionary.root',
  HEAD: 'dictionary.inTitle',
  TEXT: 'dictionary.inText',
  WORDS: 'dictionary.inWords',
};

/** A kind of books. */
interface BookKind {
  /** Its code. */
  readonly category: DictionaryCategory;
  /** Its name's text key. */
  readonly label: string;
}

/** The counts of a search. */
interface CountsOf {
  /** The search. */
  readonly q: string;
  /** Each book's results, once they are here. */
  readonly counts: DtoDictionarySearch['counts'] | null;
}

/** The kinds of books, in the order they are shown, with their names' text keys. */
const KINDS: readonly BookKind[] = [
  { category: 'LANGUAGE', label: 'dictionary.group.language' },
  { category: 'GHARIB', label: 'dictionary.group.gharib' },
  { category: 'TERMS', label: 'dictionary.group.terms' },
  { category: 'TOPICS', label: 'dictionary.group.topics' },
  { category: 'COLLOQUIAL', label: 'dictionary.group.colloquial' },
];

/**
 * The Arabic dictionary (F52): one box for a root, a word or a sentence in all the books or the chosen ones, the found
 * words tinted; without a search, the books and their roots by letter. Everything chosen is in the address, so that a
 * search can be shared. The texts are drawn as received.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-dictionary',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink, ButtonComponent, TextFieldComponent, LocalDigitsPipe],
  templateUrl: './dictionary.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DictionaryComponent {
  /** The search (`?q=`). */
  readonly q = input<string>();

  /** The codes of the chosen books, separated by commas (`?books=`); none for all. */
  readonly books = input<string>();

  /** The kind of books searched in (`?kind=`), when no book is chosen. */
  readonly kind = input<string>();

  /** The letter whose roots are listed (`?letter=`). */
  readonly letter = input<string>();

  /** The dictionary. */
  private readonly service = inject(DictionaryService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** Puts the choices in the address. */
  private readonly router = inject(Router);

  /** The letters. */
  protected readonly letters = LETTERS;

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The search in the address. */
  protected readonly query = computed(() => (this.q() ?? '').trim());

  /** What is typed in the box; the address's search until the visitor types. */
  protected readonly typed = linkedSignal(() => this.query());

  /** The chosen books. */
  protected readonly chosen = computed(() => (this.books() ?? '').split(',').filter((c) => c));

  /** The kind in the address, when it is one of the kinds and no book is chosen. */
  protected readonly shownKind = computed(() => (this.chosen().length ? null : (KINDS.find((k) => k.category === this.kind())?.category ?? null)));

  /** Whether the list of books to choose from is open. */
  protected readonly picking = signal(false);

  /** The books. Asked again after the usual minute: they may arrive while the application is open. */
  protected readonly list = injectQuery(() => ({
    queryKey: ['dictionaries'],
    queryFn: () => this.service.getDictionaries(),
  }));

  /**
   * The name of the project the files come from, as its licence asks for it. An invisible right-to-left mark after the
   * bracket keeps its Arabic and Latin parts in order on a page written from the right.
   */
  protected readonly creditName = computed(() => (this.list.data()?.credit.name ?? '').replace(') ', ')\u200f '));

  /** The books by kind, each with its edition in one line. */
  protected readonly shelves = computed(() =>
    KINDS.map((k) => ({
      ...k,
      books: (this.list.data()?.dictionaries ?? [])
        .filter((b) => b.category === k.category)
        .map((b) => ({ ...b, printed: [b.publisher, b.edition].filter((x) => x).join('، ') || new URL(b.sourceUrl).host })),
    })).filter((k) => k.books.length),
  );

  /** The books searched in: the chosen ones, or those of the chosen kind; none for all. */
  private readonly searched = computed(() => {
    const kind = this.shownKind();
    return kind ? (this.shelves().find((k) => k.category === kind)?.books ?? []).map((b) => b.code) : this.chosen();
  });

  /** The answers, page after page. */
  protected readonly results = injectInfiniteQuery(() => ({
    queryKey: ['dictionary-search', this.query(), this.searched()],
    queryFn: ({ pageParam }) => this.service.search(this.query(), this.searched(), pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => ((last.page + 1) * last.size < last.total ? last.page + 1 : undefined),
    enabled: this.query().length > 0 && (!this.shownKind() || this.searched().length > 0),
  }));

  /** The first page, with the total and the count of each book. */
  protected readonly first = computed(() => this.results.data()?.pages[0] ?? null);

  /** The results of each book for the search, kept while other books are chosen: they do not depend on the choice. */
  private readonly counts = linkedSignal<CountsOf, ReadonlyMap<string, number>>({
    source: () => ({ q: this.query(), counts: this.first()?.counts ?? null }),
    computation: ({ q, counts }, before) =>
      counts ? new Map(counts.map((c) => [c.dictionary, c.count])) : before?.source.q === q ? before.value : new Map(),
  });

  /** The kinds with results, and their books with results or chosen. */
  protected readonly found = computed(() =>
    this.shelves()
      .map((k) => ({
        ...k,
        count: k.books.reduce((sum, b) => sum + (this.counts().get(b.code) ?? 0), 0),
        books: k.books
          .map((b) => ({ ...b, count: this.counts().get(b.code) ?? 0 }))
          .filter((b) => b.count || this.chosen().includes(b.code)),
      }))
      .filter((k) => k.books.length || k.category === this.shownKind()),
  );

  /** Every result so far, each with its snippet cut for tinting. */
  protected readonly hits = computed(() =>
    (this.results.data()?.pages ?? []).flatMap((p) => p.results).map((hit) => ({
      ...hit,
      foundIn: FOUND_IN[hit.match],
      pieces: textPieces(hit.snippet, hit.marks) as readonly TextPiece[],
    })),
  );

  /** The letter in the address, when it is one of the letters. */
  protected readonly shownLetter = computed(() => LETTERS.find((l) => l === this.letter()) ?? null);

  /** The roots of the letter. */
  protected readonly roots = injectQuery(() => ({
    queryKey: ['dictionary-roots', this.shownLetter()],
    queryFn: () => this.service.getRoots(this.shownLetter() ?? ''),
    enabled: this.shownLetter() !== null && !this.query(),
    staleTime: 60 * 60 * 1000,
    placeholderData: keepPreviousData,
  }));

  /** Searches for what is typed. */
  protected submit(): void {
    this.go({ q: this.typed().trim() || null, letter: null });
  }

  /**
   * Adds a book to the chosen ones, or takes it out; `null` chooses all.
   *
   * @param code the book's code
   */
  protected choose(code: string | null): void {
    const now = this.chosen();
    const next = code === null ? [] : now.includes(code) ? now.filter((c) => c !== code) : [...now, code];
    this.go({ books: next.length ? next.join(',') : null, kind: null });
  }

  /**
   * Searches in the books of one kind, or in all again when it was chosen already.
   *
   * @param category the kind
   */
  protected chooseKind(category: DictionaryCategory): void {
    this.go({ books: null, kind: this.shownKind() === category ? null : category });
  }

  /**
   * A book's title.
   *
   * @param code its code
   * @returns its title, or the code until the books are loaded
   */
  protected titleOf(code: string): string {
    return this.list.data()?.dictionaries.find((d) => d.code === code)?.title ?? code;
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
   * Changes the address, which changes the page.
   *
   * @param queryParams what changes in it
   */
  private go(queryParams: Record<string, string | null>): void {
    void this.router.navigate(['/', this.lang(), 'dictionary'], { queryParams, queryParamsHandling: 'merge' });
  }
}
