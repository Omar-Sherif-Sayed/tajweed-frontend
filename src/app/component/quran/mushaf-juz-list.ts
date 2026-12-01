import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { DtoJuz, DtoSurah } from '@shared/schema/response/quran';
import { SettingsService } from '@shared/service/settings.service';
import { juzSurahs } from '@shared/utils/mushaf-page';
import { localNumber, surahName } from '@shared/utils/quran-text';

/**
 * Beside the printed pages (design 3): the colour direction's landscape, and every surah read in the juz of the page —
 * the one the juz begins inside first, with «من الآية …» — each linked to the page it is read from, the surah being read
 * marked. Split from the mushaf page on 2026-12-01 (the review: the page did too many jobs).
 */
@Component({
  selector: 'tj-mushaf-juz-list',
  imports: [TranslatePipe, RouterLink],
  template: `
    <img [src]="landscape()" alt="" class="aspect-[3/1] w-full rounded-xl object-cover" />
    @if (juz(); as j) {
      <h2 class="mt-4 font-heading text-base font-bold text-ink">{{ 'quran.juz' | translate: { n: num(j) } }}</h2>
      <ul class="mt-1 text-sm">
        @for (s of list(); track s.number) {
          <li>
            <a
              [routerLink]="['/', lang(), 'quran', 'page', s.page]"
              class="flex items-center justify-between border-b border-border px-0.5 py-1.5"
              [class.font-bold]="s.number === current()"
              [class.text-ink]="s.number === current()"
            >
              <span>
                @if (s.number === current()) {
                  <span class="me-1.5 inline-block size-1.5 rounded-full bg-dot align-middle"></span>
                }
                {{ num(s.number) }} · {{ nameOf(s.number) }}
                @if (s.fromAyah) {
                  <span class="text-xs text-muted">· {{ 'player.from' | translate }} {{ num(s.fromAyah) }}</span>
                }
              </span>
              <span class="text-muted">{{ num(s.page) }}</span>
            </a>
          </li>
        }
      </ul>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MushafJuzListComponent {
  /** The juz of the page shown, or `null` while it loads. */
  readonly juz = input<number | null>(null);

  /** The 30 juz, or `undefined` while they load. */
  readonly juzs = input<readonly DtoJuz[] | undefined>(undefined);

  /** The 114 surahs, or `undefined` while they load. */
  readonly surahs = input<readonly DtoSurah[] | undefined>(undefined);

  /** The surah being read, marked in the list. */
  readonly current = input<number | null>(null);

  /** The interface language and the colour direction. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The landscape of the colour direction, day or night. */
  protected readonly landscape = computed(() => {
    const p = this.settings.preferences();
    return `/landscapes/${p.direction}-${p.night ? 'night' : 'day'}.svg`;
  });

  /** The surahs read in the juz. */
  protected readonly list = computed(() => {
    const juz = this.juz();
    const juzs = this.juzs();
    const surahs = this.surahs();
    return juz && juzs && surahs ? juzSurahs(juz, juzs, surahs) : [];
  });

  /**
   * A surah's name in the interface language.
   *
   * @param n - the surah
   * @returns its name
   */
  protected nameOf(n: number): string {
    const s = this.surahs()?.find((x) => x.number === n);
    return s ? surahName(s, this.lang()) : localNumber(n, this.lang());
  }

  /**
   * A number in the interface language.
   *
   * @param n - the number
   * @returns the number, formatted
   */
  protected num(n: number): string {
    return localNumber(n, this.lang());
  }
}
