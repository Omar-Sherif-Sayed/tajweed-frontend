import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { IconComponent } from '@shared/component/general/icon/icon';
import { AyahFocus, AyahFocusService } from '@shared/service/ayah-focus.service';
import { PlayerService } from '@shared/service/audio/player.service';
import { QuranService } from '@shared/service/integration/quran/quran.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber, surahName } from '@shared/utils/quran-text';
import { ButtonComponent } from '@shared/component/general/button/button';
import { IconButtonComponent } from '@shared/component/general/icon-button/icon-button';
import { SeekBarComponent } from '@shared/component/business/seek-bar/seek-bar';

/**
 * The player bar at the bottom of every page (F3, F7, F11): what is playing — the surah and ayah with the reciter and
 * his riwayah, or the station — its controls, the button to the ayah being recited, the seek bar of a surah file,
 * «جارٍ إعادة الاتصال…» while the player reconnects, «listening only» for a riwayah other than Hafs, and the sources' credits (client guide §5 rule 7).
 */
@Component({
  selector: 'tj-player-bar',
  imports: [TranslatePipe, IconComponent, RouterLink, ButtonComponent, IconButtonComponent, SeekBarComponent],
  templateUrl: './player-bar.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlayerBarComponent {
  /** The player. */
  protected readonly player = inject(PlayerService);

  /** The surahs' names. */
  private readonly quran = inject(QuranService);

  /** The interface language. */
  protected readonly settings = inject(SettingsService);

  /** Shows the recited ayah on the page opened. */
  private readonly focus = inject(AyahFocusService);

  /** Opens the page of the recited ayah. */
  private readonly router = inject(Router);

  /** The surahs, for their names. */
  private readonly surahs = injectQuery(() => ({
    queryKey: ['surahs', this.settings.preferences().lang],
    queryFn: () => this.quran.getSurahs(),
    staleTime: Infinity,
    enabled: this.player.active(),
  }));

  /** Arabic for the reciter's and station's names in Arabic-script languages, English otherwise. */
  protected readonly arabicNames = computed(() => ['ar', 'ur', 'fa', 'ps'].includes(this.settings.preferences().lang));

  /** The name of the surah playing. */
  protected readonly surahTitle = computed(() => {
    const now = this.player.now();
    if (now?.kind !== 'recitation') {
      return '';
    }
    const surah = this.surahs.data()?.find((s) => s.number === now.surah);
    return surah ? surahName(surah, this.settings.preferences().lang) : localNumber(now.surah, this.settings.preferences().lang);
  });

  /** The title of what is playing. */
  protected readonly title = computed(() => {
    const now = this.player.now();
    if (!now) {
      return '';
    }
    if (now.kind === 'radio') {
      return this.arabicNames() ? now.station.nameAr : now.station.nameEn;
    }
    const name = this.surahTitle();
    return now.ayah ? `${name} ${localNumber(now.ayah, this.settings.preferences().lang)}` : name;
  });

  /** The reciter's name and the recitation's riwayah (always said — the author, 2026-11-22). */
  protected readonly subtitle = computed(() => {
    const now = this.player.now();
    if (!now) {
      return '';
    }
    if (now.kind === 'radio') {
      return now.station.riwayah ? (this.arabicNames() ? now.station.riwayah.nameAr : now.station.riwayah.nameEn) : '';
    }
    const r = now.recitation;
    return this.arabicNames()
      ? `${r.reciterNameAr} · ${r.recitation.riwayah.nameAr}`
      : `${r.reciterNameEn} · ${r.recitation.riwayah.nameEn}`;
  });

  /** The credits of the sources (mp3quran, EveryAyah). */
  protected readonly credits = computed(() => {
    const now = this.player.now();
    return now?.kind === 'recitation' ? now.recitation.credits : [];
  });

  /** Whether the recitation is listening only (not Hafs — AGENTS.md §6.7). */
  protected readonly listeningOnly = computed(() => {
    const now = this.player.now();
    return now?.kind === 'recitation' && now.recitation.recitation.listeningOnly;
  });

  /** The ayah being recited, when the recitation follows the text; at a surah's opening, before its timings say, ayah 1. */
  protected readonly recited = computed<AyahFocus | null>(() => {
    const now = this.player.now();
    if (now?.kind !== 'recitation' || this.listeningOnly()) {
      return null;
    }
    const ayah = now.ayah || (this.player.timings().length ? 1 : null);
    return ayah ? { surah: now.surah, ayah } : null;
  });

  /** Whether «next surah» applies. */
  protected readonly canSkip = computed(() => {
    const now = this.player.now();
    return now?.kind === 'recitation' && now.mode !== 'range';
  });

  /**
   * Opens the ayah being recited (the author, 2026-12-25): in the reader by surah when that is what is open, otherwise on
   * its printed page.
   */
  protected async toAyah(): Promise<void> {
    const at = this.recited();
    if (!at) {
      return;
    }
    const quran = ['/', this.settings.preferences().lang, 'quran'];
    if (/\/quran\/\d+/.test(this.router.url)) {
      this.focus.show(at);
      await this.router.navigate([...quran, at.surah], { queryParams: { ayah: at.ayah } });
      return;
    }
    const { page } = await this.quran.getAyah(at.surah, at.ayah);
    this.focus.show(at);
    await this.router.navigate([...quran, 'page', page]);
  }
}
