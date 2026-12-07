import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { DtoAdhkarQuran, DtoAdhkarText } from '@shared/schema/response/adhkar';
import { adhkarSegments } from '@shared/utils/adhkar-text';
import { mushafNumber } from '@shared/utils/quran-text';

/**
 * A text of «حصن المسلم» as printed: its words in Arabic, each Quran passage from the Tanzil text in the Quran font
 * with the ayah numbers, each footnote mark as a small number, and the footnotes — the book's takhrij — under it.
 */
@Component({
  selector: 'tj-adhkar-text',
  templateUrl: './adhkar-text.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdhkarTextComponent {
  /** The text with its footnotes and passages. */
  readonly body = input.required<DtoAdhkarText>();

  /** Whether the footnotes are listed under the text. */
  readonly footnotes = input(true);

  /** The text's size: `lg` for a dhikr on its own page, `base` in a list. */
  readonly size = input<'lg' | 'base'>('lg');

  /** The pieces, in reading order. */
  protected readonly segments = computed(() => adhkarSegments(this.body()));

  /**
   * A number as the book and the mushaf print it.
   *
   * @param n the number
   * @returns Arabic-Indic digits
   */
  protected num(n: number): string {
    return mushafNumber(n);
  }

  /**
   * The end-of-ayah sign with the ayah's number, which the Quran font draws as the printed ornament.
   *
   * @param n the ayah's number
   * @returns U+06DD followed by the digits
   */
  protected endMark(n: number): string {
    return '۝' + mushafNumber(n);
  }

  /**
   * A passage's reference, e.g. «البقرة ١٥٢».
   *
   * @param q the passage
   * @returns the surah's name and the ayahs
   */
  protected reference(q: DtoAdhkarQuran): string {
    const to = q.ayahTo !== q.ayahFrom ? '–' + mushafNumber(q.ayahTo) : '';
    return q.surahName + ' ' + mushafNumber(q.ayahFrom) + to;
  }
}
