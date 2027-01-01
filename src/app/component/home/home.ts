import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { IconComponent } from '@shared/component/general/icon/icon';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { PaintingComponent } from '@shared/component/business/painting/painting';
import { MinuteClock } from '@shared/service/minute-clock.service';
import { PrayerStripComponent } from './prayer-strip';
import { QuranService } from '@shared/service/integration/quran/quran.service';
import { ReadingService } from '@shared/service/reading.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber, surahName } from '@shared/utils/quran-text';
import { LIVES, TILES } from '@shared/constants/home-icons';
import { findSection } from '@shared/constants/sections';

/** Each short home label leads to one catalogue entry. The last tile opens the directory itself. */
const FEATURES: Record<(typeof TILES | typeof LIVES)[number]['key'], string> = {
  'nav.quran': 'f2',
  'nav.recitation': 'f3',
  'feature.f6': 'f6',
  'nav.prayer': 'f8',
  'nav.qibla': 'f10',
  'feature.f12': 'f12',
  'feature.f23': 'f23',
  'feature.f14': 'f14',
  'nav.hadith': 'f13',
  'nav.radio': 'f7',
  'nav.search': 'f16',
  'feature.f52': 'f52',
  'nav.mosques': 'f46',
  'nav.hijri': 'f27',
  'nav.virtues': 'f29',
  'nav.islamicDays': 'f35',
  'nav.misbaha': 'f24',
  'feature.f54': 'f54',
  'feature.f39': 'f39',
  'feature.f48': 'f48',
  'nav.hifz': 'f30',
  'nav.khatma': 'f31',
  'nav.notes': 'f32',
  'nav.tracker': 'f37',
  'nav.kids': 'f41',
  'nav.zakat': 'f42',
  'nav.sources': 'f17',
  'nav.settings': 'f18',
  'sections.title': 'sections',
  'nav.prophets': 'f20',
  'feature.f55': 'f55',
  'nav.companions': 'f21',
  'nav.caliphs': 'f22',
  'nav.scholars': 'f51',
};

/**
 * The tiles that lead somewhere: a section that is not ready yet stands only in «كل الأقسام», and comes back to the home by
 * itself on the day it is ready (the author, 2026-12-29).
 *
 * @param tiles the prototype's labels and icons
 * @returns the tiles, each with its path under the current language
 */
function destinations(tiles: typeof TILES | typeof LIVES) {
  return tiles.flatMap((tile) => {
    const id = FEATURES[tile.key];
    const path = id === 'sections' ? id : findSection(id)?.path;
    return path ? [{ ...tile, path }] : [];
  });
}

/** Resume reading alongside the selected painting, then prayer times and the flat directory. */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-home',
  imports: [TranslatePipe, IconComponent, PaintingComponent, PrayerStripComponent, LoadErrorComponent, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  /** The interface language and direction. */
  protected readonly settings = inject(SettingsService);

  /** The reading position is local. Wait until hydration before using it. */
  private readonly reading = inject(ReadingService);

  /** Browser time becomes available after hydration. */
  private readonly now = inject(MinuteClock).now;

  /** Start on page one until the visitor has saved a position. */
  protected readonly position = computed(() => (this.now() && this.reading.position()) ?? { surah: 1, ayah: 1, page: 1 });

  /** The Quran index, without downloading ayah text on the home. */
  private readonly quran = inject(QuranService);

  /** The sections. */
  protected readonly tiles = destinations(TILES);

  /** The Lives. */
  protected readonly lives = destinations(LIVES);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Cached index shared with the reader. */
  protected readonly surahs = injectQuery(() => ({
    queryKey: ['surahs', this.lang()],
    queryFn: () => this.quran.getSurahs(),
    staleTime: Infinity,
  }));

  /** Juz boundaries are only needed for a saved printed page. */
  protected readonly juzs = injectQuery(() => ({
    queryKey: ['juzs'],
    queryFn: () => this.quran.getJuzs(),
    enabled: (this.position().page ?? 0) > 1,
    staleTime: Infinity,
  }));

  /** The title and location in the current script, keeping an ayah bookmark distinct from a page. */
  protected readonly bookmark = computed(() => {
    const { page, surah, ayah } = this.position();
    const entry = this.surahs.data()?.find((item) => item.number === surah);
    const juz = page === 1 ? 1 : this.juzs.data()?.filter((item) => item.startPage <= (page ?? 0)).at(-1)?.number;
    const lang = this.lang();
    return {
      name: entry ? surahName(entry, lang) : null,
      page: page ? localNumber(page, lang) : null,
      juz: juz ? localNumber(juz, lang) : null,
      ayah: localNumber(ayah, lang),
    };
  });
}
