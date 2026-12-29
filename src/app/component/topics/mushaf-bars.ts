import { ChangeDetectionStrategy, Component, computed, inject, input, model, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ChoiceComponent } from '@shared/component/general/choice/choice';
import { languageOf } from '@shared/constants/languages';
import { DtoTopicSurah } from '@shared/schema/response/topic';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { injectSurahNames } from './topic-texts';

/** The surahs of the mushaf. */
const SURAHS = 114;

/** The width of a surah's column in the drawing. */
const STEP = 10;

/** The height of the drawing. */
const HEIGHT = 150;

/** A surah's bar. */
interface Bar {
  /** The surah. */
  readonly surah: number;
  /** What is counted in it. */
  readonly ayahs: number;
  /** Its start on the line. */
  readonly x: number;
  /** Its height. */
  readonly height: number;
}

/**
 * The mushaf as 114 bars, one a surah in the mushaf's order, from the side the interface is written from. A surah is chosen in the
 * drawing, or in the list of numbers under it, which is the drawing's form for the keyboard and for screen readers.
 */
@Component({
  selector: 'tj-mushaf-bars',
  imports: [TranslatePipe, ChoiceComponent],
  templateUrl: './mushaf-bars.html',
  styleUrl: './mushaf-bars.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MushafBarsComponent {
  /** The surahs that have something to count. */
  readonly surahs = input.required<readonly DtoTopicSurah[]>();

  /** The text key of what is counted, with `n`. */
  readonly counted = input('topics.nAyahs');

  /** The surah chosen, or null. */
  readonly chosen = model<number | null>(null);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The surahs' names. */
  protected readonly surahOf = injectSurahNames();

  /** The interface language's code. */
  private readonly lang = computed(() => this.settings.preferences().lang);

  /** The surah under the pointer, or null. */
  protected readonly pointed = signal<number | null>(null);

  /** Whether the mushaf runs from the right. */
  private readonly rtl = computed(() => languageOf(this.lang())?.dir === 'rtl');

  /** The drawing's frame. */
  protected readonly frame = `0 0 ${SURAHS * STEP} ${HEIGHT}`;

  /** All that is counted. */
  protected readonly total = computed(() => this.surahs().reduce((n, s) => n + s.ayahs, 0));

  /** The bars. */
  protected readonly bars = computed<readonly Bar[]>(() => {
    const counts = new Map(this.surahs().map((s) => [s.surah, s.ayahs]));
    const most = Math.max(1, ...counts.values());
    return Array.from({ length: SURAHS }, (_, i) => {
      const ayahs = counts.get(i + 1) ?? 0;
      return {
        surah: i + 1,
        ayahs,
        x: (this.rtl() ? SURAHS - 1 - i : i) * STEP + 1.5,
        height: ayahs ? Math.max(6, (ayahs / most) * (HEIGHT - 8)) : 2,
      };
    });
  });

  /** The surah the line over the drawing speaks of. */
  protected readonly said = computed(() => {
    const surah = this.pointed() ?? this.chosen();
    return surah ? this.bars()[surah - 1] : null;
  });

  /**
   * The surah whose column is under the pointer.
   *
   * @param event the pointer's event
   * @returns the surah
   */
  private under(event: MouseEvent): number {
    const box = (event.currentTarget as Element).getBoundingClientRect();
    const along = (this.rtl() ? box.right - event.clientX : event.clientX - box.left) / box.width;
    return Math.min(SURAHS, Math.max(1, Math.floor(along * SURAHS) + 1));
  }

  /**
   * Names the surah under the pointer.
   *
   * @param event the pointer's event
   */
  protected point(event: MouseEvent): void {
    this.pointed.set(this.under(event));
  }

  /**
   * Chooses the surah pressed in the drawing: the nearest that has anything, since a column is narrow on a phone.
   *
   * @param event the press
   */
  protected press(event: MouseEvent): void {
    const at = this.under(event);
    const nearest = [...this.surahs()].sort((a, b) => Math.abs(a.surah - at) - Math.abs(b.surah - at))[0];
    this.pointed.set(null);
    this.chosen.set(nearest?.surah ?? null);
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
