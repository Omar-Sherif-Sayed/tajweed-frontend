import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, DOCUMENT, effect, inject, input, linkedSignal, PLATFORM_ID, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { BookTextComponent } from '@shared/component/business/book-text/book-text';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { TextToolbarComponent } from '@shared/component/business/text-toolbar/text-toolbar';
import { ChoiceComponent } from '@shared/component/general/choice/choice';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';
import { ToggleGroupComponent, ToggleOption } from '@shared/component/general/toggle-group/toggle-group';
import { TashkeelPipe } from '@shared/pipes/tashkeel.pipe';
import { DtoQuranPassage } from '@shared/schema/response/text';
import { DtoBookChapter, DtoBookItem, BookCode } from '@shared/schema/response/book';
import { PlayerService } from '@shared/service/audio/player.service';
import { RecitationChoice } from '@shared/service/audio/recitation-choice';
import { BookPlaceService } from '@shared/service/book-place.service';
import { BookService } from '@shared/service/integration/book/book.service';
import { ReciterService } from '@shared/service/integration/reciter/reciter.service';
import { describePage } from '@shared/service/page-head.service';
import { SettingsService } from '@shared/service/settings.service';
import { TextDisplayService, TextSection } from '@shared/service/text-display.service';
import { bookPlainText, hasTashkeel } from '@shared/utils/book-text';
import { localNumber, mushafNumber, reportLink } from '@shared/utils/quran-text';
import { isMarked } from '@shared/utils/tashkeel';
import { BookFigure, figureOf, mapOf } from './book-figures';
import { BOOK_SECTIONS, ItemOrigin, isSaid, listedBook, listOf, noticeOf, originOf, shownItems } from './book-items';

/** How long the router may still put a page just opened at its top, in milliseconds. */
const SETTLE = 60;

/** The height the site's header covers, in pixels. */
const HEADER = 120;

/**
 * One chapter of the duas (F23), the ruqyah (F38), the Names of Allah (F39), a second book of adhkar (F12) or a book of the virtues (F29), as printed: its paragraphs and points as
 * text — those of the books that explain with a link to each of their ayahs in the reader — and every dua, ayah or dhikr in a card with its takhrij, copy, share and print. An ayah's card plays it in the reciter the visitor chose
 * and opens it in the reader; where the book states a count, a counter. The chapter of the duas has a search and a
 * filter: from the Quran, from the Sunnah (the author, 2026-11-20). In the adhkar every numbered hadith has its card, in «الكلم الطيب», «عمل اليوم والليلة», «الدعوات الكبير» and al-Tabarani's «الدعاء» every text.
 * The page remembers on the device where the visitor stopped (F14) and opens there when the address asks for it.
 */
@Component({
  host: { class: 'design-page', '(window:scroll)': 'onScroll()' },
  selector: 'tj-book-chapter',
  imports: [
    LoadErrorComponent, TranslatePipe,
    RouterLink,
    BookTextComponent,
    TextToolbarComponent,
    TextFieldComponent,
    ToggleGroupComponent,
    ChoiceComponent,
    TashkeelPipe,
  ],
  templateUrl: './book-chapter.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookChapterComponent {
  /** Whether the title has its tashkeel, and needs more room between its lines. */
  protected readonly isMarked = isMarked;

  /** The book, from the route. */
  readonly book = input.required<BookCode>();

  /** The chapter's place in the book, from the address. */
  readonly chapter = input.required<string>();

  /** The part asked for in the address: `quran` or `sunnah`. */
  readonly from = input<string | undefined>();

  /** The book asked for in the address (`?list=`): of the Names, al-Qahtani's without it; or of the adhkar. */
  readonly list = input<string | undefined>();

  /** The place of the text to open at (`?at=`), where the visitor stopped. */
  readonly at = input<string | undefined>();

  /** The place of the last text asked for in the address (`?to=`), with {@link at}: a subject means those texts of the chapter. */
  readonly to = input<string | undefined>();

  /** The books. */
  private readonly bookService = inject(BookService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** Where the visitor stopped in the books. */
  private readonly places = inject(BookPlaceService);

  /** The page. */
  private readonly document = inject(DOCUMENT);

  /** The one player. */
  private readonly player = inject(PlayerService);

  /** The recitations. */
  private readonly reciters = inject(ReciterService);

  /** The recitation the visitor chose. */
  private readonly choice = inject(RecitationChoice);

  /** How the visitor reads the texts: the tashkeel and the size. */
  protected readonly display = inject(TextDisplayService);

  /** Whether the page runs in a browser (for the vibration). */
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Whose tashkeel the visitor shows or hides here. */
  protected readonly section = computed<TextSection>(() => {
    const path = this.path();
    return path === 'adhkar' || path === 'virtues' ? path : 'duas';
  });

  /** Whether the texts show their tashkeel. */
  protected readonly shown = computed(() => this.display.shown(this.section()));

  /** Whether the chapter is written with a tashkeel. */
  protected readonly vocalised = computed(() => {
    const c = this.data.data();
    return !!c && [...(c.intro ? [c.intro] : []), ...c.items.map((i) => i.body)].some(hasTashkeel);
  });

  /** The section's path. */
  protected readonly path = computed(() => BOOK_SECTIONS[this.book()].path);

  /** Whether the book explains — the Names, «الطب النبوي», the virtues, the books of knowledge — and is not a list of words to be said. */
  protected readonly explains = computed(() => ['names', 'books'].includes(this.path()) || ['TIBB_NABAWI', 'FADAIL_QURAN', 'FADAIL_NASAI', 'TIBYAN_NAWAWI'].includes(this.code()));

  /** The text key of the licence its text is under, or `null` for a section's first book, whose notice stands with its chapters. */
  protected readonly licence = computed(() => (listOf(this.code()) === null ? null : noticeOf(this.code())));

  /** The book shown. */
  private readonly code = computed(() => listedBook(this.book(), this.list()) ?? this.book());

  /** What the links to the book's other pages keep in the address. */
  protected readonly keep = computed(() => ({ list: listedBook(this.book(), this.list()) ? this.list() : null }));

  /** The chapter's place in the book. */
  protected readonly number = computed(() => Number(this.chapter()));

  /** The chapter. */
  protected readonly data = injectQuery(() => ({
    queryKey: ['book-chapter', this.code(), this.number()],
    queryFn: () => this.bookService.getChapter(this.code(), this.number()),
    staleTime: 24 * 60 * 60 * 1000,
  }));

  /** The filter: what the address asks for, until the visitor chooses. */
  protected readonly origin = linkedSignal<ItemOrigin>(() => {
    const from = this.from();
    return from === 'quran' || from === 'sunnah' ? from : 'all';
  });

  /** What the visitor typed. */
  protected readonly query = signal('');

  /** Whether the chapter holds duas of both origins — then it has the filter and the search. */
  protected readonly filtered = computed(() => {
    const items = this.data.data()?.items.filter((i) => i.number !== null && isSaid(i)) ?? [];
    return this.code() === 'DUA_KITAB_SUNNAH' && items.some((i) => originOf(i) === 'quran') && items.some((i) => originOf(i) === 'sunnah');
  });

  /** The items shown. */
  protected readonly items = computed(() => {
    const items = this.data.data()?.items ?? [];
    return this.filtered() ? shownItems(items, this.origin(), this.query()) : items;
  });

  /** The filter's choices. */
  protected readonly origins: readonly ToggleOption[] = [
    { value: 'all', label: '', key: 'book.all' },
    { value: 'quran', label: '', key: 'd6_from_quran' },
    { value: 'sunnah', label: '', key: 'd6_from_sunnah' },
  ];

  /** How many times are left of each counted item, by its place. */
  private readonly left = signal<Readonly<Record<number, number>>>({});

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The link that reports a mistake in this chapter. */
  protected readonly report = computed(() => reportLink(`${this.path()} ${this.keep().list ?? ''} ${this.number()}`.replace('  ', ' ')));

  /** The wait before the place is kept, so scrolling keeps it at most twice a second and always its end; `null` without one. */
  private keeping: ReturnType<typeof setTimeout> | null = null;

  /** Opens at the text the address asks for once the chapter is drawn and the router has scrolled, and remembers the chapter. */
  constructor() {
    describePage({ name: () => this.data.data()?.title, error: () => this.data.error() });
    effect(() => {
      const chapter = this.data.data();
      const at = Number(this.at() ?? 0);
      if (!this.browser || !chapter) {
        return;
      }
      untracked(() => this.keepPlace(chapter, at || null));
      if (at) {
        setTimeout(() => this.document.querySelector(`[data-item="${at}"]`)?.scrollIntoView({ block: 'start' }), SETTLE);
      }
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.keeping ?? undefined));
  }

  /** Remembers the text at the top of the screen, once the scrolling has gone on for a moment. */
  protected onScroll(): void {
    this.keeping ??= setTimeout(() => {
      this.keeping = null;
      this.keepTop();
    }, 500);
  }

  /** Remembers the text at the top of the screen. */
  private keepTop(): void {
    const chapter = this.data.data();
    if (!chapter) {
      return;
    }
    const shown = Array.from(this.document.querySelectorAll<HTMLElement>('[data-item]'));
    const top = shown.findIndex((el) => el.getBoundingClientRect().bottom > HEADER);
    if (top >= 0) {
      this.keepPlace(chapter, top === 0 ? null : Number(shown[top].dataset['item']));
    }
  }

  /**
   * Remembers a place in the book.
   *
   * @param chapter the chapter
   * @param item the place of its text, or `null` at its beginning
   */
  private keepPlace(chapter: DtoBookChapter, item: number | null): void {
    this.places.keep(chapter.source.code, { chapter: chapter.number, title: chapter.title, item });
  }

  /**
   * Whether an item gets a card.
   *
   * @param i the item
   * @returns whether it is words to be said
   */
  protected said(i: DtoBookItem): boolean {
    if (['KALIM_TAYYIB', 'DAWAT_KABIR', 'DUA_TABARANI', 'FADAIL_NASAI', 'YAWM_NASAI', 'YAWM_SUNNI'].includes(this.code())) {
      return !i.heading;
    }
    return this.path() === 'adhkar' ? i.number !== null : !this.explains() && isSaid(i);
  }

  /**
   * Whether an item is one of the texts a subject means.
   *
   * @param i the item
   * @returns whether it lies between the two places of the address
   */
  protected meant(i: DtoBookItem): boolean {
    return i.position >= Number(this.at() ?? 0) && i.position <= Number(this.to() ?? 0);
  }

  /** The map that the manuscript draws for this chapter, or `null`. */
  protected readonly map = computed(() => mapOf(this.code(), this.number()));

  /**
   * The figure that follows a text.
   *
   * @param i the text
   * @returns the figure of the book's edition, or `null`
   */
  protected figure(i: DtoBookItem): BookFigure | null {
    return figureOf(this.code(), this.number(), i.position);
  }

  /**
   * The visitor's choice of the filter.
   *
   * @param value the choice
   */
  protected choose(value: string | number): void {
    this.origin.set(value as ItemOrigin);
  }

  /**
   * How many times are left of an item.
   *
   * @param i the item
   * @returns the number
   */
  protected leftOf(i: DtoBookItem): number {
    return this.left()[i.position] ?? i.repeatCount ?? 0;
  }

  /**
   * Counts one; a press after the last begins the count again.
   *
   * @param i the item
   */
  protected tap(i: DtoBookItem): void {
    const left = this.leftOf(i) > 0 ? this.leftOf(i) - 1 : (i.repeatCount ?? 0);
    this.left.update((all) => ({ ...all, [i.position]: left }));
    if (left === 0 && this.browser && 'vibrate' in navigator) {
      navigator.vibrate(120);
    }
  }

  /**
   * Plays the ayahs of a passage in the recitation the visitor chose.
   *
   * @param q the passage
   */
  protected async listen(q: DtoQuranPassage): Promise<void> {
    const recitation = await this.reciters.getRecitation(this.choice.id());
    await this.player.playRecitation({ recitation, surah: q.surah, mode: 'range', from: q.ayahFrom, to: q.ayahTo });
  }

  /**
   * A passage's reference as the mushaf writes it.
   *
   * @param q the passage
   * @returns e.g. «البقرة ١٢٧»
   */
  protected reference(q: DtoQuranPassage): string {
    return `${q.surahName} ${mushafNumber(q.ayahFrom)}${q.ayahTo === q.ayahFrom ? '' : '–' + mushafNumber(q.ayahTo)}`;
  }

  /**
   * An item as copied or shared: its words with the Tanzil words of its passages.
   *
   * @param i the item
   * @returns plain text
   */
  protected copyText(i: DtoBookItem): string {
    return bookPlainText(i.body);
  }

  /**
   * The source under a copied item: the book, the item's number and page, and the book's takhrij.
   *
   * @param c the chapter
   * @param i the item
   * @returns the source lines
   */
  protected copySource(c: DtoBookChapter, i: DtoBookItem): string {
    const notes = i.body.footnotes.map((f, k) => `(${mushafNumber(k + 1)}) ${f.text}`);
    const page = i.page === null ? '' : ` · ص ${mushafNumber(i.page)}`;
    return [`«${c.source.title}» — ${c.source.author}${page}`, ...notes].join('\n');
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
