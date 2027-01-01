import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';
import { DtoTopicSummary } from '@shared/schema/response/topic';
import { TopicService } from '@shared/service/integration/topic/topic.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';
import { injectSurahNames, topicKey, topicOfDay } from './topic-texts';

/** «أبواب العلم» (F54): the subjects by group, a search in their names, and a subject of the day. */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-topics-index',
  imports: [LoadErrorComponent, RouterLink, TranslatePipe, TextFieldComponent],
  templateUrl: './topics-index.html',
  styleUrl: './topics-index.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopicsIndexComponent {
  /** The subjects. */
  private readonly service = inject(TopicService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The names of the subjects in the interface language. */
  private readonly translate = inject(TranslateService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** What is typed in the search box. */
  protected readonly query = signal('');

  /** The groups. */
  protected readonly topics = injectQuery(() => ({
    queryKey: ['topics'],
    queryFn: () => this.service.getTopics(),
    staleTime: 60 * 60 * 1000,
  }));

  /** The surahs' names. */
  protected readonly surahOf = injectSurahNames();

  /** The groups with the subjects whose name answers the search. */
  protected readonly groups = computed(() =>
    (this.topics.data()?.groups ?? [])
      .map((g) => ({ ...g, topics: g.topics.filter((t) => matchesSearch(`${t.nameAr} ${this.name(t)}`, this.query())) }))
      .filter((g) => g.topics.length > 0),
  );

  /** The subject of the day. */
  protected readonly today = computed(() => topicOfDay((this.topics.data()?.groups ?? []).flatMap((g) => g.topics), Date.now()));

  /**
   * A subject's name in the interface language, or its Arabic name.
   *
   * @param topic the subject
   * @returns the name
   */
  protected name(topic: DtoTopicSummary): string {
    return this.text(topicKey(topic), topic.nameAr);
  }

  /**
   * A text of the interface, or the Arabic when the interface has none.
   *
   * @param key the text's key
   * @param arabic the Arabic
   * @returns the text
   */
  protected text(key: string, arabic: string): string {
    const found: string = this.translate.instant(key);
    return found === key ? arabic : found;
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
