import { isPlatformBrowser } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, inject, PLATFORM_ID, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { IconComponent } from '@shared/component/general/icon/icon';
import { LogoMarkComponent } from '@shared/component/general/icon/logo-mark';
import { HijriService } from '@shared/service/hijri.service';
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
  'nav.mosques': 'f46',
  'nav.hijri': 'f27',
  'nav.virtues': 'f29',
  'nav.islamicDays': 'f35',
  'nav.misbaha': 'f24',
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
  'nav.companions': 'f21',
  'nav.caliphs': 'f22',
  'nav.scholars': 'f51',
};

/**
 * Resolves a tile using the catalogue's current availability, including waiting pages.
 *
 * @param tile the prototype's label and icon
 * @returns the tile and its path under the current language
 */
function destination(tile: (typeof TILES | typeof LIVES)[number]) {
  const id = FEATURES[tile.key];
  const path = id === 'sections' ? id : findSection(id)?.path ?? 'sections/' + id;
  return { ...tile, path };
}

/**
 * The home page: the Hijri date and the time at the top (F27 — the author, 2026-11-20), «continue reading» from the
 * position kept on the device, every section of design 7's home, and the Lives last.
 */
@Component({
  selector: 'tj-home',
  imports: [TranslatePipe, IconComponent, LogoMarkComponent, RouterLink],
  templateUrl: './home.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  /** The interface language. */
  protected readonly settings = inject(SettingsService);

  /** The reading position. */
  protected readonly reading = inject(ReadingService);

  /** The Hijri date. */
  private readonly hijri = inject(HijriService);

  /** The surahs' names. */
  private readonly quran = inject(QuranService);

  /** The sections. */
  protected readonly tiles = TILES.map(destination);

  /** The Lives. */
  protected readonly lives = LIVES.map(destination);

  /** The current time — set in the browser only, so the server's clock and time zone are never shown. */
  protected readonly now = signal<Date | null>(null);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The surahs, for the name of the reading position. */
  private readonly surahs = injectQuery(() => ({
    queryKey: ['surahs', this.lang()],
    queryFn: () => this.quran.getSurahs(),
    staleTime: Infinity,
    enabled: this.reading.position() !== null,
  }));

  /** The Hijri date, in the interface language. */
  protected readonly hijriDate = computed(() => {
    const now = this.now();
    return now ? this.hijri.format(now, this.lang()) : '';
  });

  /** The time where the visitor is. */
  protected readonly time = computed(() => {
    const now = this.now();
    return now ? new Intl.DateTimeFormat(this.lang(), { hour: 'numeric', minute: '2-digit' }).format(now) : '';
  });

  /** «Al-Baqarah 255» — where the visitor stopped. */
  protected readonly position = computed(() => {
    const p = this.reading.position();
    const s = this.surahs.data()?.find((x) => x.number === p?.surah);
    return p && s ? `${surahName(s, this.lang())} ${localNumber(p.ayah, this.lang())}` : null;
  });

  /** Starts the clock in the browser, every minute's change. */
  constructor() {
    const browser = isPlatformBrowser(inject(PLATFORM_ID));
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      if (!browser) {
        return;
      }
      this.now.set(new Date());
      const timer = setInterval(() => this.now.set(new Date()), 15_000);
      destroy.onDestroy(() => clearInterval(timer));
    });
  }
}
