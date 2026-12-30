import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { TashkeelPipe } from '@shared/pipes/tashkeel.pipe';
import { DtoAdhkarQuran, DtoAdhkarText } from '@shared/schema/response/adhkar';
import { SettingsService } from '@shared/service/settings.service';
import { adhkarSegments, hasTashkeel } from '@shared/utils/adhkar-text';
import { FoundPiece, foundPieces } from '@shared/utils/highlight';
import { mushafNumber } from '@shared/utils/quran-text';

/**
 * A text of «حصن المسلم» as printed: its words in Arabic, each Quran passage from the Tanzil text in the Quran font
 * with the ayah numbers, each footnote mark as a small number, and the footnotes — the book's takhrij — under it.
 * Without tashkeel when the visitor hides it: the book's words and footnotes only, never a Quran passage — and never a
 * text the backend flags as holding the Quran's words outside ﴿ ﴾ (the author, 2026-12-09: when unsure, keep it).
 */
@Component({
  selector: 'tj-adhkar-text',
  imports: [TashkeelPipe, TranslatePipe],
  templateUrl: './adhkar-text.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdhkarTextComponent {
  /** The visitor's language, in which a passage that is not shown says so. */
  private readonly settings = inject(SettingsService);

  /** The text with its footnotes and passages. */
  readonly body = input.required<DtoAdhkarText>();

  /** Whether the footnotes are listed under the text. */
  readonly footnotes = input(true);

  /** Whether the tashkeel of the book's words is shown (the Quran passages always keep theirs). */
  readonly tashkeel = input(true);

  /** The text's size: `lg` for a dhikr on its own page, `base` in a list. */
  readonly size = input<'lg' | 'base'>('lg');

  /** The words searched, tinted in the book's own words; empty for none. */
  readonly query = input('');

  /** The language of the visitor. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Whether the text holds words of the Quran outside ﴿ ﴾ — a missing flag (an older backend) counts as yes. */
  protected readonly quranWording = computed(() => this.body().quranWording !== false);

  /** Whether the tashkeel is drawn: asked for, or kept because the text holds words of the Quran. */
  protected readonly vocalised = computed(() => this.tashkeel() || this.quranWording());

  /** Whether to say that the tashkeel was kept: the visitor hides it, and there is one. */
  protected readonly kept = computed(() => !this.tashkeel() && this.quranWording() && hasTashkeel(this.body()));

  /** The pieces, in reading order. */
  protected readonly segments = computed(() => adhkarSegments(this.body()));

  /**
   * The book's words cut at the words searched.
   *
   * @param text the words
   * @returns the pieces
   */
  protected pieces(text: string): readonly FoundPiece[] {
    return foundPieces(text, this.query());
  }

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
