import { ChangeDetectionStrategy, Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectInfiniteQuery, injectQuery } from '@tanstack/angular-query-experimental';
import { BookChaptersComponent } from '@component/books/book-chapters';
import { BookFoundComponent } from '@component/books/book-found';
import { BookOption, BookOptionsComponent } from '@component/books/book-options';
import { injectBookSearch } from '@component/books/book-search';
import { BookSourceComponent } from '@component/books/book-source';
import { booksBeside, VIRTUE_BOOKS } from '@component/books/book-items';
import { BookTextComponent } from '@shared/component/business/book-text/book-text';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { TextToolbarComponent } from '@shared/component/business/text-toolbar/text-toolbar';
import { ButtonComponent } from '@shared/component/general/button/button';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';
import { TashkeelPipe } from '@shared/pipes/tashkeel.pipe';
import { DtoAdhkarSource, DtoAdhkarVirtue } from '@shared/schema/response/adhkar';
import { DtoHadithCategory, DtoHadithSummaryPage } from '@shared/schema/response/hadith';
import { AdhkarService } from '@shared/service/integration/adhkar/adhkar.service';
import { BookService } from '@shared/service/integration/book/book.service';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { SettingsService } from '@shared/service/settings.service';
import { TextDisplayService } from '@shared/service/text-display.service';
import { bookPlainText } from '@shared/utils/book-text';
import { localNumber, mushafNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';
import { isAuthentic, VIRTUE_CATEGORIES } from '@shared/utils/virtues';
import { ChoiceComponent } from '@shared/component/general/choice/choice';

/** The most hadiths a virtue category holds (HadeethEnc, 2026-11-29: 41), so one page lists it all. */
const PAGE_SIZE = 100;

/** The hadiths a page of the search holds. */
const FOUND_SIZE = 50;

/** HadeethEnc and «حصن المسلم» by their name in the address (`?list=`), beside those of {@link VIRTUE_BOOKS}. */
const ENCYCLOPEDIA = 'hadeethenc';
const HISN_LIST = 'hisn';

/**
 * The virtues (F29, design 3) — the virtue of the Quran and its surahs, of prayer, fasting, Zakat, Hajj, dhikr and good
 * deeds, from HadeethEnc's own categories (its permission of 2026-11-22). Each hadith is listed with its grade as
 * HadeethEnc states it, and only those graded sahih or hasan (AGENTS.md F29); the hadith opens in full on the hadith
 * screen, with its explanation and HadeethEnc's credit. Then the virtues «حصن المسلم» states (the author, 2026-12-07:
 * «لو لقيت أي فضل فيه حطه في قسم الفضائل») — «فضل الذكر» piece by piece with its takhrij, the chapters on a virtue,
 * and the footnotes that state a dhikr's virtue — each in the book's words, with a link to its dhikr, and the text
 * tools (tashkeel, size, copy, share, print). Between them the two books named «فضائل القرآن», Ibn Kathir's and al-Nasa'i's, and al-Nawawi's «التبيان في آداب حملة القرآن»,
 * whole and in their own words (the author, 2026-12-27), their chapters opening on their own page. All of them are shown, or one (`?list=`); what is typed
 * searches those shown (`?q=`).
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-virtues',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink, BookTextComponent, TextToolbarComponent, TashkeelPipe, ChoiceComponent, ButtonComponent, TextFieldComponent, BookOptionsComponent, BookChaptersComponent, BookFoundComponent, BookSourceComponent],
  templateUrl: './virtues.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VirtuesComponent implements OnInit {
  /** The source chosen (`?list=`), or all without it. */
  readonly list = input<string>();

  /** What the address asks to search. */
  readonly q = input<string>();

  /** Puts the source in the address. */
  private readonly router = inject(Router);

  /** The books of virtues. */
  private readonly bookService = inject(BookService);

  /** The hadiths. */
  private readonly hadith = inject(HadithService);

  /** «حصن المسلم». */
  private readonly adhkar = inject(AdhkarService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The category opened. */
  protected readonly openId = signal<number | null>(null);

  /** HadeethEnc's categories, for the titles in the interface language. */
  protected readonly categories = injectQuery(() => ({
    queryKey: ['hadith-categories', this.settings.preferences().lang],
    queryFn: () => this.hadith.getCategories(),
    staleTime: 60 * 60 * 1000,
  }));

  /** The virtues «حصن المسلم» states. */
  protected readonly hisn = injectQuery(() => ({
    queryKey: ['adhkar-virtues'],
    queryFn: () => this.adhkar.getVirtues(),
    staleTime: 24 * 60 * 60 * 1000,
  }));

  /** The virtue categories, in their order, as HadeethEnc names them. */
  protected readonly virtues = computed<DtoHadithCategory[]>(() => {
    const all = this.categories.data()?.categories ?? [];
    return VIRTUE_CATEGORIES.map((id) => all.find((c) => c.id === id)).filter((c): c is DtoHadithCategory => !!c);
  });

  /** The books of virtues. */
  private readonly allBooks = injectQuery(() => ({
    queryKey: ['books', 'VIRTUES'],
    queryFn: () => this.bookService.getBooks('VIRTUES'),
    staleTime: 24 * 60 * 60 * 1000,
  }));

  /** The books of virtues the backend has. */
  private readonly books = computed(() => booksBeside(VIRTUE_BOOKS, this.allBooks.data()?.books));

  /** The source chosen, one of those there are: empty for all. */
  protected readonly chosen = computed(() => {
    const list = this.list() ?? '';
    return [ENCYCLOPEDIA, HISN_LIST, ...this.books().map((b) => b.list)].includes(list) ? list : '';
  });

  /** Whether HadeethEnc's hadiths are shown. */
  protected readonly encyclopedia = computed(() => !this.chosen() || this.chosen() === ENCYCLOPEDIA);

  /** Whether the virtues of «حصن المسلم» are shown. */
  protected readonly hisnShown = computed(() => !this.chosen() || this.chosen() === HISN_LIST);

  /** The books shown. */
  protected readonly shownBooks = computed(() => this.books().filter((b) => !this.chosen() || this.chosen() === b.list));

  /** The search in the texts of the books of virtues. */
  protected readonly search = injectBookSearch(() => 'VIRTUES', () => VIRTUE_BOOKS[this.chosen()] ?? null);

  /** HadeethEnc's virtue categories whose title answers what is typed. */
  protected readonly shownVirtues = computed(() => this.virtues().filter((c) => matchesSearch(c.title, this.search.query())));

  /** The hadiths of the virtue categories that answer the search, page after page. */
  protected readonly foundHadiths = injectInfiniteQuery(() => ({
    queryKey: ['virtues-search', this.search.searched(), this.settings.preferences().lang],
    queryFn: ({ pageParam }) => this.hadith.searchEncyclopedia(this.search.searched(), VIRTUE_CATEGORIES, pageParam, FOUND_SIZE),
    initialPageParam: 0,
    getNextPageParam: (last: DtoHadithSummaryPage) => ((last.page + 1) * last.size < last.total ? last.page + 1 : undefined),
    staleTime: 60 * 60 * 1000,
    enabled: this.search.searched().length > 0,
  }));

  /** Those of them graded sahih or hasan. */
  protected readonly authenticFound = computed(() => (this.foundHadiths.data()?.pages ?? []).flatMap((p) => p.hadiths).filter((h) => isAuthentic(h.grade)));

  /** The virtues of «حصن المسلم» that answer what is typed. */
  protected readonly hisnVirtues = computed(() =>
    (this.hisn.data()?.virtues ?? []).filter((v) => matchesSearch(`${v.chapterTitle} ${v.body.text}`, this.search.query())),
  );

  /** The sources to choose from, with what the search found in each once it is all read. */
  protected readonly options = computed<readonly BookOption[]>(() => {
    const credit = this.categories.data()?.credit.name;
    const hisn = this.hisn.data()?.source;
    const searched = this.search.searched() !== '';
    return [
      { list: '', title: '', found: null },
      ...(credit ? [{ list: ENCYCLOPEDIA, title: credit, found: searched && this.foundHadiths.data() && !this.foundHadiths.hasNextPage() ? this.authenticFound().length : null }] : []),
      ...this.books().map((b) => ({ list: b.list, title: `${b.book.source.title} — ${b.book.source.author}`, found: this.search.count(b.book.source.code) })),
      ...(hisn ? [{ list: HISN_LIST, title: hisn.title, found: searched ? this.hisnVirtues().length : null }] : []),
    ];
  });

  /** The hadiths of the category opened. */
  protected readonly hadiths = injectQuery(() => ({
    queryKey: ['hadith-list-all', this.openId(), this.settings.preferences().lang],
    queryFn: () => this.hadith.getCategoryHadiths(this.openId()!, 0, PAGE_SIZE),
    enabled: this.openId() !== null,
    staleTime: 60 * 60 * 1000,
  }));

  /** The authentic hadiths of the category opened. */
  protected readonly authentic = computed(() => (this.hadiths.data()?.hadiths ?? []).filter((h) => isAuthentic(h.grade)));

  /** How many were left out as not sahih or hasan. */
  protected readonly leftOut = computed(() => (this.hadiths.data()?.hadiths.length ?? 0) - this.authentic().length);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Starts with the address's search. */
  ngOnInit(): void {
    this.search.start(this.q());
  }

  /**
   * Chooses the source shown and searched; the search stays.
   *
   * @param list its name in the address
   */
  protected choose(list: string): void {
    void this.router.navigate([], { queryParams: { list: list || null }, queryParamsHandling: 'merge' });
  }

  /**
   * Opens a category, or closes it when it is open.
   *
   * @param id the category
   */
  protected toggle(id: number): void {
    this.openId.update((o) => (o === id ? null : id));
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

  /** How the visitor reads the texts: the tashkeel and the size. */
  protected readonly display = inject(TextDisplayService);

  /** Whether the virtues show their tashkeel. */
  protected readonly shown = computed(() => this.display.shown('virtues'));

  /**
   * A virtue as copied or shared: the book's words with the Tanzil words of its passages.
   *
   * @param v the virtue
   * @returns plain text
   */
  protected copyText(v: DtoAdhkarVirtue): string {
    return bookPlainText(v.body);
  }

  /**
   * The source under a copied virtue: its part of the book, the book, and the book's takhrij.
   *
   * @param v the virtue
   * @param source the book
   * @returns the source lines
   */
  protected copySource(v: DtoAdhkarVirtue, source: DtoAdhkarSource): string {
    const notes = v.body.footnotes.map((f, i) => `(${mushafNumber(i + 1)}) ${f.text}`);
    return [`${v.chapterTitle} — «${source.title}» — ${source.author}`, ...notes].join('\n');
  }
}
