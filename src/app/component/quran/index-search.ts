import { ChangeDetectionStrategy, Component, computed, effect, inject, input, OnInit, output, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { ButtonComponent } from '@shared/component/general/button/button';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';
import { DtoAyah, DtoJuz, DtoSearchHit, DtoSurah } from '@shared/schema/response/quran';
import { AyahFocusService } from '@shared/service/ayah-focus.service';
import { QuranService } from '@shared/service/integration/quran/quran.service';
import { SettingsService } from '@shared/service/settings.service';
import { hitWords, HitWord, indexMatches, IndexMatches } from '@shared/utils/index-search';
import { localNumber, mushafNumber, surahName } from '@shared/utils/quran-text';

/** How many found ayahs the index shows; the search page has them all. */
const SHOWN = 5;

/** How long typing must rest before the ayahs are searched, in milliseconds. */
const REST = 300;

/**
 * The index's search (F2, F16; the author, 2026-12-25): one box for a surah's name or number, words of an ayah, an ayah
 * such as `2:255`, a page or a juz. The surahs, the page and the juz are found while typing, from the index itself; the
 * ayahs by the backend's search. Everything opens on its printed page, a found ayah tinted there. What was searched
 * stays in the address (`?q=`), so that going back shows it again.
 */
@Component({
  selector: 'tj-index-search',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink, ButtonComponent, TextFieldComponent],
  templateUrl: './index-search.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IndexSearchComponent implements OnInit {
  /** What the address asks to search. */
  readonly q = input<string>();

  /** The 114 surahs. */
  readonly surahs = input.required<readonly DtoSurah[]>();

  /** The 30 juz, or none before they load. */
  readonly juzs = input.required<readonly DtoJuz[]>();

  /** Whether something is typed: the index then leaves its place to the results. */
  readonly searching = output<boolean>();

  /** The Quran's search. */
  private readonly quran = inject(QuranService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface's texts, for the words typed beside a number. */
  private readonly texts = inject(TranslateService);

  /** Keeps the query in the address. */
  private readonly router = inject(Router);

  /** Shows a found ayah on its page. */
  private readonly focus = inject(AyahFocusService);

  /** What is typed. */
  protected readonly typed = signal('');

  /** What is searched: what was typed when the typing rested. */
  protected readonly query = signal('');

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The surahs, the page and the juz the typed text names. */
  protected readonly matches = computed<IndexMatches>(() => {
    this.lang();
    return indexMatches(this.typed(), this.surahs(), {
      surah: this.texts.instant('player.surah'),
      page: (n) => this.texts.instant('quran.page', { n }),
      juz: (n) => this.texts.instant('quran.juz', { n }),
    });
  });

  /** The juz found, with where it starts. */
  protected readonly juz = computed(() => this.juzs().find((j) => j.number === this.matches().juz) ?? null);

  /** The ayahs found. */
  protected readonly found = injectQuery(() => ({
    queryKey: ['index-search', this.query(), this.lang()],
    queryFn: () => this.quran.search(this.query(), 0, SHOWN),
    enabled: this.query().length > 0 && this.matches().words,
    staleTime: 60 * 60 * 1000,
  }));

  /** Whether the ayahs shown belong to what is typed now. */
  protected readonly waiting = computed(() => this.matches().words && (this.typed().trim() !== this.query() || this.found.isPending()));

  /** The surahs found: the index's own, then those only the backend's spellings know. */
  protected readonly surahsFound = computed<readonly DtoSurah[]>(() => {
    const own = this.matches().surahs;
    const more = this.waiting() || !this.matches().words ? [] : (this.found.data()?.surahs ?? []);
    return [...own, ...more.filter((s) => !own.some((o) => o.number === s.number))];
  });

  /** Whether nothing at all was found. */
  protected readonly nothing = computed(() => {
    const m = this.matches();
    const f = m.words ? this.found.data() : undefined;
    return !this.waiting() && !this.found.isError() && !this.surahsFound().length && !m.page && !m.juz && !f?.ayah && !f?.total;
  });

  /** Searches once the typing rests, and says whether there is anything to search. */
  constructor() {
    effect((onCleanup) => {
      const typed = this.typed().trim();
      this.searching.emit(!!typed);
      if (typed === this.query()) {
        return;
      }
      const rest = setTimeout(() => {
        // A result opened meanwhile goes first: writing the address now would cancel it.
        if (this.router.currentNavigation()) {
          this.query.set(typed);
        } else {
          void this.keep(typed);
        }
      }, REST);
      onCleanup(() => clearTimeout(rest));
    });
  }

  /** Starts with the address's query. */
  ngOnInit(): void {
    const q = (this.q() ?? '').trim();
    this.typed.set(q);
    this.query.set(q);
  }

  /**
   * Searches what is typed and keeps it in the address.
   *
   * @param q what is typed
   */
  private async keep(q: string): Promise<void> {
    this.query.set(q);
    await this.router.navigate([], { queryParams: { q: q || null }, replaceUrl: true });
  }

  /** Enter: opens the ayah or the page when that is the one thing named, otherwise every result of the search. */
  protected async submit(): Promise<void> {
    const q = this.typed().trim();
    const m = this.matches();
    const quran = ['/', this.lang(), 'quran', 'page'];
    if (!q) {
      return;
    }
    if (q !== this.query()) {
      // Enter came before the typing rested: the address is written first, so that it does not cancel what is opened.
      await this.keep(q);
    }
    const pages = [...m.surahs.map((s) => s.startPage), ...(m.page ? [m.page] : []), ...(this.juz() ? [this.juz()!.startPage] : [])];
    if (!m.words) {
      if (pages.length === 1) {
        await this.router.navigate([...quran, pages[0]]);
      }
      return;
    }
    const ayah = this.waiting() ? null : this.found.data()?.ayah;
    if (ayah) {
      this.show(ayah);
      await this.router.navigate([...quran, ayah.page]);
      return;
    }
    await this.router.navigate(['/', this.lang(), 'search'], { queryParams: { q } });
  }

  /**
   * Asks the page being opened to show an ayah.
   *
   * @param a the ayah
   */
  protected show(a: DtoAyah): void {
    this.focus.show({ surah: a.surahNumber, ayah: a.number, mark: true });
  }

  /**
   * The words of a found ayah, the matched ones to be tinted.
   *
   * @param hit the hit
   * @returns the words
   */
  protected words(hit: DtoSearchHit): HitWord[] {
    return hitWords(hit);
  }

  /**
   * A surah's name in the interface language.
   *
   * @param n the surah
   * @returns its name
   */
  protected nameOf(n: number): string {
    const s = this.surahs().find((x) => x.number === n);
    return s ? surahName(s, this.lang()) : this.num(n);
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
   * The ayah number as printed.
   *
   * @param n the number
   * @returns the digits
   */
  protected mushaf(n: number): string {
    return mushafNumber(n);
  }
}
