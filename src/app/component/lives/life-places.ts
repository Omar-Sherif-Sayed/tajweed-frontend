import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { TopicPassageComponent } from '@component/topics/topic-passage';
import { injectSurahNames } from '@component/topics/topic-texts';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { ButtonComponent } from '@shared/component/general/button/button';
import { ChoiceComponent } from '@shared/component/general/choice/choice';
import { DtoLifePlace } from '@shared/schema/response/life';
import { LifeService } from '@shared/service/integration/life/life.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';

/** Up to this many places are shown at once. */
const ALL_AT_ONCE = 10;

/** How many of the longest are shown first when there are more. */
const LONGEST = 8;

/** The places of the Quran a scholar quotes in his chapters: the longest first shown, then all; a place opens with its ayahs and their explanation. */
@Component({
  selector: 'tj-life-places',
  imports: [LoadErrorComponent, TranslatePipe, ButtonComponent, ChoiceComponent, TopicPassageComponent],
  templateUrl: './life-places.html',
  styleUrl: './life-places.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LifePlacesComponent {
  /** The places, in the order of the mushaf. */
  readonly places = input.required<readonly DtoLifePlace[]>();

  /** The Lives. */
  private readonly service = inject(LifeService);

  /** The surahs' names. */
  private readonly surahOf = injectSurahNames();

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Whether all are shown; other places start with the longest. */
  protected readonly every = linkedSignal<readonly DtoLifePlace[], boolean>({ source: () => this.places(), computation: (p) => p.length <= ALL_AT_ONCE });

  /** The place opened, or null. */
  protected readonly opened = linkedSignal<readonly DtoLifePlace[], DtoLifePlace | null>({ source: () => this.places(), computation: () => null });

  /** The places shown now. */
  protected readonly shown = computed(() => {
    const all = this.places();
    if (this.every()) {
      return all;
    }
    const longest = new Set([...all].sort((a, b) => b.ayahTo - b.ayahFrom - (a.ayahTo - a.ayahFrom)).slice(0, LONGEST));
    return all.filter((p) => longest.has(p));
  });

  /** The passage of the place opened. */
  protected readonly passage = injectQuery(() => {
    const p = this.opened();
    return {
      queryKey: ['life-passage', p?.surah, p?.ayahFrom, p?.ayahTo],
      queryFn: () => this.service.getPassage(p!.surah, p!.ayahFrom, p!.ayahTo),
      enabled: p !== null,
      staleTime: Infinity,
    };
  });

  /**
   * A place in words.
   *
   * @param place the place
   * @returns e.g. «البقرة ١٢٤ – ١٢٩»
   */
  protected said(place: DtoLifePlace): string {
    const ayahs = [...new Set([place.ayahFrom, place.ayahTo])].map((n) => this.num(n)).join(' – ');
    return `${this.surahOf(place.surah) || place.surahName} ${ayahs}`;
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
