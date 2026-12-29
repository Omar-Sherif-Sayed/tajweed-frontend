import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { DtoTopicPassage } from '@shared/schema/response/topic';
import { SettingsService } from '@shared/service/settings.service';
import { TextDisplayService } from '@shared/service/text-display.service';
import { localNumber, mushafNumber } from '@shared/utils/quran-text';
import { injectSurahNames } from './topic-texts';

/**
 * A passage of the Quran in a subject: its words from the mushaf's text, where it stands (a link to the reader), and what
 * the book of explanation says on it, opened by the visitor.
 */
@Component({
  // The passage is Arabic in every interface: its line stands at the side its words begin from.
  host: { dir: 'rtl' },
  selector: 'tj-topic-passage',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './topic-passage.html',
  styleUrl: './topic-passage.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopicPassageComponent {
  /** The passage. */
  readonly passage = input.required<DtoTopicPassage>();

  /** The book of explanation. */
  readonly tafsirName = input<string | null>(null);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The size the visitor reads at. */
  protected readonly display = inject(TextDisplayService);

  /** The surahs' names. */
  private readonly nameOf = injectSurahNames();

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The surah's name. */
  protected readonly surah = computed(() => this.nameOf(this.passage().surah) || this.passage().surahName);

  /** The ayah, or the first and the last. */
  protected readonly range = computed(() => {
    const { ayahFrom, ayahTo } = this.passage();
    return [...new Set([ayahFrom, ayahTo])].map((n) => localNumber(n, this.lang())).join(' – ');
  });

  /**
   * The number after an ayah, as the mushaf prints it.
   *
   * @param n the number
   * @returns the digits
   */
  protected end(n: number): string {
    return mushafNumber(n);
  }
}
