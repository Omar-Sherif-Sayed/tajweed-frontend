import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectInfiniteQuery, injectQuery } from '@tanstack/angular-query-experimental';
import { ADHKAR_BOOKS, chapterParts } from '@component/duas/dua-items';
import { AdhkarTextComponent } from '@shared/component/business/adhkar-text/adhkar-text';
import { TextToolbarComponent } from '@shared/component/business/text-toolbar/text-toolbar';
import { ButtonComponent } from '@shared/component/general/button/button';
import { DtoAdhkarSearchHit } from '@shared/schema/response/adhkar';
import { AdhkarService } from '@shared/service/integration/adhkar/adhkar.service';
import { DuaService } from '@shared/service/integration/dua/dua.service';
import { SettingsService } from '@shared/service/settings.service';
import { TextDisplayService } from '@shared/service/text-display.service';
import { adhkarPlainText } from '@shared/utils/adhkar-text';
import { localNumber, mushafNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';

/** «حصن المسلم» in the backend's search. */
const HISN = 'HISN_ALMUSLIM';

/** How long typing must rest before the texts are searched, in milliseconds. */
const REST = 300;

/** A book of adhkar to choose. */
interface BookOption {
  /** Its name in the address (`?list=`): empty for «حصن المسلم», `all` for every book. */
  readonly list: string;
  /** Its title, or empty for every book. */
  readonly title: string;
  /** Its texts that answer the search, or `null` without a search. */
  readonly found: number | null;
}

/**
 * The adhkar (F12, design 3 — like the Hisn al-Muslim application, the author's choice of 2026-11-20): every chapter
 * of «حصن المسلم», «فضل الذكر» first, searchable; the book's two sources — its author's official site and sunnah.com
 * (the author, 2026-12-07) — and its notice under the list. Beside it, al-Nawawi's «الأذكار» with its chapters under its
 * parts; one book or both (`?list=`; the author, 2026-12-26: never one source). What is typed filters the chapters, then
 * searches the texts of the book chosen, or of both; it stays in the address (`?q=`).
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-adhkar-index',
  imports: [NgTemplateOutlet, TranslatePipe, RouterLink, TextFieldComponent, ButtonComponent, AdhkarTextComponent, TextToolbarComponent],
  templateUrl: './adhkar-index.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdhkarIndexComponent implements OnInit {
  /** The book chosen (`?list=`): a name of {@link ADHKAR_BOOKS}, `all`, or «حصن المسلم» without it. */
  readonly list = input<string>();

  /** What the address asks to search. */
  readonly q = input<string>();

  /** Puts the book and the search in the address. */
  private readonly router = inject(Router);

  /** The other books. */
  private readonly duas = inject(DuaService);

  /** How the visitor reads the texts: the tashkeel and the size. */
  protected readonly display = inject(TextDisplayService);

  /** The adhkar. */
  private readonly adhkar = inject(AdhkarService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** What the visitor typed. */
  protected readonly query = signal('');

  /** The book's parts. */
  protected readonly chapters = injectQuery(() => ({
    queryKey: ['adhkar-chapters'],
    queryFn: () => this.adhkar.getChapters(),
    staleTime: 24 * 60 * 60 * 1000,
  }));

  /** «فضل الذكر» and the 132 chapters, those matching the search (the preface is linked apart). */
  protected readonly shown = computed(() => {
    const q = this.query().trim();
    return (this.chapters.data()?.chapters ?? []).filter(
      (c) => c.number >= 0 && (!q || matchesSearch(c.title + ' ' + c.number, q)),
    );
  });

  /** The books of duas, of the Names and of adhkar. */
  private readonly allBooks = injectQuery(() => ({
    queryKey: ['dua-books'],
    queryFn: () => this.duas.getBooks(),
    staleTime: 24 * 60 * 60 * 1000,
  }));

  /** The books of adhkar beside «حصن المسلم», those the backend has. */
  private readonly others = computed(() =>
    Object.entries(ADHKAR_BOOKS).flatMap(([list, code]) => {
      const book = this.allBooks.data()?.books.find((b) => b.source.code === code);
      return book ? [{ list, book }] : [];
    }),
  );

  /** The book chosen, one of the books there are: empty for «حصن المسلم». */
  protected readonly chosen = computed(() => {
    const list = this.list() ?? '';
    return this.others().length && (list === 'all' || this.others().some((o) => o.list === list)) ? list : '';
  });

  /** Whether «حصن المسلم» is shown. */
  protected readonly hisn = computed(() => !this.chosen() || this.chosen() === 'all');

  /** The other books shown, each with its chapters that match the search, under their parts. */
  protected readonly shownOthers = computed(() =>
    this.others()
      .filter((o) => this.chosen() === 'all' || this.chosen() === o.list)
      .map((o) => ({ ...o, parts: chapterParts(o.book.chapters, this.query().trim()) })),
  );

  /** What is searched in the texts: what was typed when the typing rested. */
  protected readonly searched = signal('');

  /** The texts found, page after page. */
  protected readonly found = injectInfiniteQuery(() => ({
    queryKey: ['adhkar-search', this.searched(), this.chosen()],
    queryFn: ({ pageParam }) => this.adhkar.search(this.searched(), this.bookCode(), pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => ((last.page + 1) * last.size < last.total ? last.page + 1 : undefined),
    staleTime: 60 * 60 * 1000,
    enabled: this.searched().length > 0,
  }));

  /** The first page of the texts found. */
  protected readonly first = computed(() => this.found.data()?.pages[0] ?? null);

  /** The books to choose from, with what the search found in each; none when «حصن المسلم» is alone. */
  protected readonly options = computed<readonly BookOption[]>(() => {
    if (!this.others().length) {
      return [];
    }
    const counts = this.searched() ? this.first()?.counts : undefined;
    const count = (code: string): number | null => (counts ? (counts.find((c) => c.book === code)?.count ?? 0) : null);
    return [
      { list: '', title: this.chapters.data()?.source.title ?? '', found: count(HISN) },
      ...this.others().map((o) => ({ list: o.list, title: `${o.book.source.title} — ${o.book.source.author}`, found: count(o.book.source.code) })),
      { list: 'all', title: '', found: counts ? counts.reduce((sum, c) => sum + c.count, 0) : null },
    ];
  });

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Searches the texts once the typing rests. */
  constructor() {
    effect((onCleanup) => {
      const typed = this.query().trim();
      if (typed === this.searched()) {
        return;
      }
      const rest = setTimeout(() => {
        this.searched.set(typed);
        // A chapter opened meanwhile goes first: writing the address now would cancel it.
        if (!this.router.currentNavigation()) {
          void this.router.navigate([], { queryParams: { q: typed || null }, queryParamsHandling: 'merge', replaceUrl: true });
        }
      }, REST);
      onCleanup(() => clearTimeout(rest));
    });
  }

  /** Starts with the address's search. */
  ngOnInit(): void {
    const q = (this.q() ?? '').trim();
    this.query.set(q);
    this.searched.set(q);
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
   * The code of the book searched in.
   *
   * @returns the code, or `null` for every book
   */
  private bookCode(): string | null {
    const list = this.chosen();
    return list === 'all' ? null : (ADHKAR_BOOKS[list] ?? HISN);
  }

  /**
   * What the link to a text found adds to its chapter's address: its book, or its number in «حصن المسلم».
   *
   * @param h the text
   * @returns the address's query
   */
  protected place(h: DtoAdhkarSearchHit): Record<string, string | number | null> {
    const list = Object.keys(ADHKAR_BOOKS).find((l) => ADHKAR_BOOKS[l] === h.book);
    return list ? { list } : { d: h.number };
  }

  /**
   * A text found, as copied or shared.
   *
   * @param h the text
   * @returns plain text
   */
  protected copyText(h: DtoAdhkarSearchHit): string {
    return adhkarPlainText(h.body);
  }

  /**
   * The source under a copied text: the book, its page, and its footnotes.
   *
   * @param h the text
   * @returns the source lines
   */
  protected copySource(h: DtoAdhkarSearchHit): string {
    const book = this.first()?.counts.find((c) => c.book === h.book);
    const page = h.page === null ? '' : ` · ص ${mushafNumber(h.page)}`;
    return [`«${book?.title}» — ${book?.author}${page}`, ...h.body.footnotes.map((f, i) => `(${mushafNumber(i + 1)}) ${f.text}`)].join('\n');
  }

  /**
   * The title of the book of a text found.
   *
   * @param h the text
   * @returns the title
   */
  protected bookTitle(h: DtoAdhkarSearchHit): string {
    return this.first()?.counts.find((c) => c.book === h.book)?.title ?? '';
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
