import { ChangeDetectionStrategy, Component, inject, input, linkedSignal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { injectInfiniteQuery } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { ButtonComponent } from '@shared/component/general/button/button';
import { DtoTopicPassagePage, DtoTopicSurah } from '@shared/schema/response/topic';
import { TopicService } from '@shared/service/integration/topic/topic.service';
import { MushafBarsComponent } from './mushaf-bars';
import { TopicPassageComponent } from './topic-passage';
import { injectSurahNames } from './topic-texts';

/**
 * Where a subject is named in the mushaf: a bar is the number of ayahs whose explanation in «التفسير الميسر» names the subject; it is
 * not a complete index, and the page says so by naming the book. Choosing a surah shows them.
 */
@Component({
  selector: 'tj-topic-mushaf',
  imports: [LoadErrorComponent, TranslatePipe, ButtonComponent, MushafBarsComponent, TopicPassageComponent],
  templateUrl: './topic-mushaf.html',
  styleUrl: './topic-mushaf.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopicMushafComponent {
  /** The subject's code. */
  readonly code = input.required<string>();

  /** The surahs that have such ayahs. */
  readonly surahs = input.required<readonly DtoTopicSurah[]>();

  /** The book of explanation. */
  readonly tafsirName = input.required<string>();

  /** The subjects. */
  private readonly service = inject(TopicService);

  /** The surahs' names. */
  protected readonly surahOf = injectSurahNames();

  /** The surah whose ayahs are shown, or null; another subject starts with none. */
  protected readonly chosen = linkedSignal<string, number | null>({ source: () => this.code(), computation: () => null });

  /** The ayahs of the surah chosen. */
  protected readonly passages = injectInfiniteQuery(() => ({
    queryKey: ['topic-ayahs', this.code(), this.chosen()],
    queryFn: ({ pageParam }) => this.service.getAyahs(this.code(), this.chosen()!, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last: DtoTopicPassagePage) => ((last.page + 1) * last.size < last.total ? last.page + 1 : undefined),
    enabled: this.chosen() !== null,
    staleTime: 60 * 60 * 1000,
  }));
}
