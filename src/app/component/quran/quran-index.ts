import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { QuranService } from '@shared/service/integration/quran/quran.service';
import { SettingsService } from '@shared/service/settings.service';
import { DtoSurah } from '@shared/schema/response/quran';
import { localNumber, surahMeaning, surahName } from '@shared/utils/quran-text';
import { ToggleGroupComponent } from '@shared/component/general/toggle-group/toggle-group';
import { IndexSearchComponent } from './index-search';

/**
 * The index of the mushaf (F2, AGENTS.md §8.1): the 114 surahs with Makki / Madani, their ayahs and first page, the 30
 * juz with where they start, and the search of both, of the pages and of the ayahs. From the backend's `/v1/surahs` and `/v1/juzs` (Tanzil's metadata).
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-quran-index',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink, ToggleGroupComponent, IndexSearchComponent],
  templateUrl: './quran-index.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuranIndexComponent {
  /** The Quran's metadata. */
  private readonly quran = inject(QuranService);

  /** The interface language. */
  protected readonly settings = inject(SettingsService);

  /** What the address asks to search (`?q=`). */
  readonly q = input<string>();

  /** Whether something is being searched: its results take the index's place. */
  protected readonly searching = signal(false);

  /** The tab shown. */
  protected readonly tab = signal<'surahs' | 'juzs'>('surahs');

  /** The surahs. */
  protected readonly surahs = injectQuery(() => ({
    queryKey: ['surahs', this.settings.preferences().lang],
    queryFn: () => this.quran.getSurahs(),
    staleTime: Infinity,
  }));

  /** The juz. */
  protected readonly juzs = injectQuery(() => ({
    queryKey: ['juzs'],
    queryFn: () => this.quran.getJuzs(),
    staleTime: Infinity,
    enabled: this.tab() === 'juzs' || this.searching(),
  }));

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /**
   * The meaning of a surah's name in the interface language, shown beside the name.
   *
   * @param s the surah
   * @returns the meaning, or `null`
   */
  protected meaningOf(s: DtoSurah): string | null {
    return surahMeaning(s, this.lang());
  }

  /**
   * A surah's name in the interface language.
   *
   * @param n the surah's number
   * @returns its name
   */
  protected nameOf(n: number): string {
    const s = this.surahs.data()?.find((x) => x.number === n);
    return s ? surahName(s, this.lang()) : String(n);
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
