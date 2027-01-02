import { DOCUMENT, isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  PLATFORM_ID,
  signal,
  viewChild,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { DtoAyah, DtoPage, DtoSurah } from '@shared/schema/response/quran';
import { AyahFocusService } from '@shared/service/ayah-focus.service';
import { PlayerService } from '@shared/service/audio/player.service';
import { describePage } from '@shared/service/page-head.service';
import { QcfFontsService } from '@shared/service/qcf-fonts.service';
import { QuranService } from '@shared/service/integration/quran/quran.service';
import { ReadingService } from '@shared/service/reading.service';
import { SettingsService } from '@shared/service/settings.service';
import { juzName, layoutPage, PageLine, quarterLabel, QuarterLabel, spreadStart } from '@shared/utils/mushaf-page';
import { localNumber, mushafNumber, reportLink, surahName } from '@shared/utils/quran-text';
import { OpeningPageComponent } from './opening-page';
import { AyahActionsComponent } from './ayah-actions';
import { MushafJuzListComponent } from './mushaf-juz-list';
import { ButtonComponent } from '@shared/component/general/button/button';

/** One page of the spread, ready to draw. */
interface DrawnPage {
  /** The page number. */
  readonly page: number;
  /** Its lines, or `null` while it loads. */
  readonly lines: PageLine[] | null;
  /** The backend's answer. */
  readonly data: DtoPage | undefined;
  /** Whether its answer is still on its way. */
  readonly asked: boolean;
}

/** The ayah whose actions are open, with its surah. */
interface OpenAyah {
  /** The ayah. */
  readonly ayah: DtoAyah;
  /** Its surah. */
  readonly surah: DtoSurah;
}

/**
 * The mushaf as printed (F2, design 3 «8 · Web — the reader on a computer, two pages like an open mushaf»): the
 * Madinah mushaf of 1405H page by page — the same 15 lines, the same words on every line, the surah bands with
 * «ترتيبها» and «آياتها», the basmala, ۞ where the printed copy has it, the page's surah, juz and hizb at the top and
 * its number at the bottom. On a computer two pages face each other, the odd page on the right; on a phone one page.
 * The letter shapes are the King Fahd Complex's: each page in its own QCF V1 font from the Quran Foundation (the
 * author, 2026-11-27), the surah names in their surah-names font, the basmala in the page-1 font; until a page's
 * font has loaded, or when the backend has no glyphs, the page is the Tanzil text exactly as received (AGENTS.md
 * §6.1) in Amiri Quran. Each line is justified to the page's width, and a line too long for the page is drawn a
 * little smaller. Beside the pages: the surahs of the juz. Tapping an ayah opens its actions.
 */
@Component({
  selector: 'tj-mushaf',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink, AyahActionsComponent, NgTemplateOutlet, MushafJuzListComponent, ButtonComponent, OpeningPageComponent],
  templateUrl: './mushaf.html',
  styleUrl: './mushaf.scss',
  host: { '(document:keydown)': 'onKey($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MushafComponent {
  /** The page, from the route (`/quran/page/:page`). */
  readonly page = input.required<string>();

  /** The Quran's pages and surahs. */
  private readonly quran = inject(QuranService);

  /** The interface language and appearance. */
  protected readonly settings = inject(SettingsService);

  /** The position and the markers. */
  protected readonly reading = inject(ReadingService);

  /** The King Fahd QCF V1 fonts. */
  protected readonly fonts = inject(QcfFontsService);

  /** The player, for the playing ayah. */
  private readonly player = inject(PlayerService);

  /** The ayah to be shown: the recited one, or one found in the index. */
  private readonly focus = inject(AyahFocusService);

  /** Opens another page. */
  private readonly router = inject(Router);

  /** The document, for the keyboard and the line fitting. */
  private readonly document = inject(DOCUMENT);

  /** Whether this runs in the browser. */
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** The spread, whose lines are fitted to the page width after each render. */
  private readonly spread = viewChild<ElementRef<HTMLElement>>('spread');

  /** The page asked for, 1 – 604. */
  protected readonly current = computed(() => {
    const n = Number(this.page());
    return Number.isInteger(n) && n >= 1 && n <= 604 ? n : 1;
  });

  /** The right-hand (odd) page of the spread. */
  protected readonly right = computed(() => spreadStart(this.current()));

  /** The spread's right-hand page. */
  protected readonly rightQuery = injectQuery(() => ({
    queryKey: ['page', this.right()],
    queryFn: () => this.quran.getPage(this.right()),
    staleTime: Infinity,
  }));

  /** The spread's left-hand page (none after 604). */
  protected readonly leftQuery = injectQuery(() => ({
    queryKey: ['page', this.right() + 1],
    queryFn: () => this.quran.getPage(this.right() + 1),
    staleTime: Infinity,
    enabled: this.right() + 1 <= 604,
  }));

  /** The surahs: names, order, ayahs, first pages. */
  protected readonly surahs = injectQuery(() => ({
    queryKey: ['surahs', this.settings.preferences().lang],
    queryFn: () => this.quran.getSurahs(),
    staleTime: Infinity,
  }));

  /** Where the juz start. */
  protected readonly juzs = injectQuery(() => ({
    queryKey: ['juzs'],
    queryFn: () => this.quran.getJuzs(),
    staleTime: Infinity,
  }));

  /** The two pages, right then left, laid out. */
  protected readonly pages = computed<DrawnPage[]>(() => {
    const out: DrawnPage[] = [];
    const right = this.rightQuery.data();
    out.push({ page: this.right(), lines: right ? layoutPage(right) : null, data: right, asked: this.rightQuery.isLoading() });
    if (this.right() + 1 <= 604) {
      const left = this.leftQuery.data();
      out.push({ page: this.right() + 1, lines: left ? layoutPage(left) : null, data: left, asked: this.leftQuery.isLoading() });
    }
    return out;
  });

  /** Whether a page came without its printed lines (a backend older than 1.7.0): asking again would not help. */
  protected readonly unprinted = computed(() => this.pages().some((p) => p.data !== undefined && (p.lines?.length ?? 0) === 0));

  /** The juz of the page asked for. */
  protected readonly juz = computed(() => {
    const p = this.pages().find((x) => x.page === this.current())?.data;
    return p?.ayahs[0]?.juz ?? null;
  });

  /** The surah being read: the one the current page's first ayah belongs to. */
  protected readonly currentSurah = computed(() => {
    const p = this.pages().find((x) => x.page === this.current())?.data;
    return p?.ayahs[0]?.surahNumber ?? null;
  });

  /** The ayah whose actions are open, with its surah. */
  protected readonly selected = signal<OpenAyah | null>(null);

  /** The ayah whose actions were opened last, as `surah:ayah`: where the keyboard goes back to. */
  private opened: string | null = null;

  /** The ayah under the pointer, as `surah:ayah` — highlighted whole, across its lines and pages. */
  protected readonly hovered = signal<string | null>(null);

  /** The ayah opened from the index's search, as `surah:ayah` — tinted until another page is opened. */
  private readonly found = signal<string | null>(null);

  /** The playing ayah, when the player follows the text (Hafs only). */
  protected readonly playing = computed(() => {
    const now = this.player.now();
    return now?.kind === 'recitation' && !now.recitation.recitation.listeningOnly && now.ayah
      ? `${now.surah}:${now.ayah}`
      : null;
  });

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The link that reports a mistake on this page. */
  protected readonly report = computed(() => reportLink(`Mushaf page ${this.current()}`));

  /** Remembers the position, and fits the lines after each render. */
  constructor() {
    const translate = inject(TranslateService);
    describePage({ name: () => translate.instant('quran.page', { n: localNumber(this.current(), this.lang()) }), error: () => this.rightQuery.error() });
    effect(() => {
      const first = this.pages().find((x) => x.page === this.current())?.data?.ayahs[0];
      if (this.browser && first) {
        this.reading.savePosition(first.surahNumber, first.number, this.current());
      }
    });
    effect(() => {
      for (const p of this.pages()) {
        if (this.browser && p.data?.qcf) {
          this.fonts.load(p.page);
        }
      }
    });
    afterRenderEffect(() => {
      const wanted = this.focus.wanted();
      const root = this.spread()?.nativeElement;
      this.pages().forEach((p) => this.fonts.ready(p.page));
      const words = wanted && root?.querySelector<HTMLElement>(`[data-ayah="${wanted.surah}:${wanted.ayah}"]`);
      if (wanted && words) {
        this.found.set(wanted.mark ? `${wanted.surah}:${wanted.ayah}` : null);
        this.focus.bring(() => words);
      }
    });
    // A single-leaf turn reveals a previously unmeasurable line. Observe only this spread.
    afterRenderEffect((cleanup) => {
      const root = this.spread()?.nativeElement;
      if (this.browser && this.right() === 1 && root) {
        const observer = new ResizeObserver(() => this.fitLines());
        root.querySelectorAll('.opening').forEach((leaf) => observer.observe(leaf));
        cleanup(() => observer.disconnect());
      }
    });
    // The words of a page are drawn anew when its font comes, and those that had the focus are gone: a reader on the keyboard who
    // closed the actions of an ayah is given its new words, whether the font came while they were open or after.
    afterRenderEffect(() => {
      this.pages().forEach((p) => this.fonts.ready(p.page));
      const place = this.opened;
      if (this.browser && place && !this.selected() && this.document.activeElement === this.document.body) {
        this.spread()?.nativeElement.querySelector<HTMLElement>(`[data-ayah="${place}"]`)?.focus({ preventScroll: true });
      }
    });
    afterRenderEffect(() => {
      this.pages();
      this.surahs.data();
      this.fonts.names();
      this.pages().forEach((p) => this.fonts.ready(p.page));
      this.fitLines();
    });
  }

  /**
   * Whether a page is drawn in the King Fahd QCF V1 glyphs: the backend has them and the page's font has loaded.
   *
   * @param p the drawn page
   * @returns `true` to draw the glyphs
   */
  protected qcf(p: DrawnPage): boolean {
    return !!p.data?.qcf && this.fonts.ready(p.page);
  }

  /**
   * A surah's number as the surah-names font reads it: three digits («004» draws An-Nisa).
   *
   * @param n the surah
   * @returns the zero-padded number
   */
  protected nameCode(n: number): string {
    return String(n).padStart(3, '0');
  }

  /**
   * A surah's name in the interface language, for the heading a screen reader hears.
   *
   * @param n the surah
   * @returns its name, or nothing before the surahs have come
   */
  protected nameOfSurah(n: number): string {
    const surah = this.surah(n);
    return surah ? surahName(surah, this.lang()) : '';
  }

  /**
   * A surah by number.
   *
   * @param n the surah
   * @returns the surah, once loaded
   */
  protected surah(n: number): DtoSurah | undefined {
    return this.surahs.data()?.find((s) => s.number === n);
  }

  /**
   * A number as the printed page writes it.
   *
   * @param n the number
   * @returns Arabic-Indic digits
   */
  protected mushaf(n: number): string {
    return mushafNumber(n);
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
   * The page header's juz, written out as the printed page has it: «الجزء الأول».
   *
   * @param data the page
   * @returns the text, from the page's first ayah
   */
  protected juzLabel(data: DtoPage): string {
    const a = data.ayahs[0];
    return a ? juzName(a.juz) : '';
  }

  /**
   * The margin label of a hizb quarter: «ربع الحزب ٥٢».
   *
   * @param hizbQuarter 1 – 240
   * @returns its words and number
   */
  protected quarter(hizbQuarter: number): QuarterLabel {
    return quarterLabel(hizbQuarter);
  }

  /**
   * An ayah as `surah:ayah`.
   *
   * @param a the ayah
   * @returns the key
   */
  protected key(a: DtoAyah): string {
    return `${a.surahNumber}:${a.number}`;
  }

  /**
   * The tint of an ayah's marker (F25), the playing ayah's highlight, or the hovered ayah's — the whole ayah on every
   * line it takes, its number too (the author, 2026-12-01: not only the line under the pointer).
   *
   * @param a the ayah
   * @returns the CSS colour, or `null`
   */
  protected background(a: DtoAyah): string | null {
    const key = this.key(a);
    if (this.playing() === key) {
      return 'var(--t-secondsoft)';
    }
    if (this.hovered() === key || this.found() === key) {
      return 'var(--t-dotsoft)';
    }
    const colour = this.reading.markerColour(a.surahNumber, a.number);
    if (colour && this.right() === 1) {
      return `color-mix(in srgb, color-mix(in srgb, var(--t-ink) var(--marker-ink), ${colour}) var(--marker-strength), var(--t-page))`;
    }
    return colour ? `${colour}26` : null;
  }

  /**
   * The colour of an ayah's number: its marker's colour, when it has one.
   *
   * @param a the ayah
   * @returns the CSS colour, or `null`
   */
  protected numberColour(a: DtoAyah): string | null {
    const colour = this.reading.markerColour(a.surahNumber, a.number);
    return colour && this.right() === 1
      ? `color-mix(in srgb, var(--t-ink) var(--number-ink), ${colour})`
      : colour ?? null;
  }

  /**
   * Marks the ayah under the pointer, or none.
   *
   * @param a the ayah, or `null` when the pointer leaves it
   */
  protected hover(a: DtoAyah | null): void {
    this.hovered.set(a ? this.key(a) : null);
  }

  /**
   * Opens an ayah's actions.
   *
   * @param a the ayah
   */
  protected open(a: DtoAyah): void {
    this.opened = this.key(a);
    const surah = this.surah(a.surahNumber);
    if (surah) {
      this.selected.set({ ayah: a, surah });
    }
  }

  /**
   * Turns the pages: forward is to the left, as in a printed mushaf.
   *
   * @param step pages to move (negative = back)
   */
  protected async turn(step: number): Promise<void> {
    this.found.set(null);
    const to = Math.min(604, Math.max(1, (Math.abs(step) === 2 ? this.right() : this.current()) + step));
    await this.router.navigate(['/', this.lang(), 'quran', 'page', to]);
  }

  /**
   * The arrow keys turn the pages: left is forward, right is back; two pages at a time when both are shown.
   *
   * @param event the key
   */
  protected onKey(event: KeyboardEvent): void {
    if (this.selected() || (event.target as HTMLElement | null)?.closest?.('input, select, textarea')) {
      return;
    }
    const wide = (this.document.defaultView?.innerWidth ?? 0) >= 1024 ? 2 : 1;
    if (event.key === 'ArrowLeft') {
      void this.turn(wide);
    } else if (event.key === 'ArrowRight') {
      void this.turn(-wide);
    }
  }

  /**
   * Keeps every printed line on one line: when a line is wider than the page, the whole page's letters are drawn a
   * little smaller — the same size on every line of a page, as printed.
   */
  private fitLines(): void {
    const root = this.spread()?.nativeElement;
    if (!this.browser || !root) {
      return;
    }
    for (const lines of Array.from(root.querySelectorAll<HTMLElement>('.mlines'))) {
      const fits = Array.from(lines.querySelectorAll<HTMLElement>('.fit'));
      fits.forEach((el) => (el.style.fontSize = ''));
      let scale = 1;
      for (const el of fits) {
        const box = el.parentElement!.clientWidth;
        if (el.scrollWidth > box && box > 0) {
          scale = Math.min(scale, box / el.scrollWidth);
        }
      }
      if (scale < 1) {
        const size = `${Math.floor(scale * 1000) / 1000}em`;
        fits.forEach((el) => (el.style.fontSize = size));
      }
    }
  }
}
