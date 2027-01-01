import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { chosenTitle } from '@component/hadith/hadith-titles';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { ListSearchComponent } from '@shared/component/general/list-search/list-search';
import { DtoTopicBook, DtoTopicSummary } from '@shared/schema/response/topic';
import { TopicService } from '@shared/service/integration/topic/topic.service';
import { describePage } from '@shared/service/page-head.service';
import { SettingsService } from '@shared/service/settings.service';
import { TopicProgressService } from '@shared/service/topic-progress.service';
import { localNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';
import { TopicMushafComponent } from './topic-mushaf';
import { TopicPassageComponent } from './topic-passage';
import { topicKey } from './topic-texts';

/** The height of a row of the branch of linked subjects. */
const ROW = 56;

/**
 * A subject of «أبواب العلم» (F54): the ayah it opens with, its path of stations with those the visitor opened, the
 * subjects linked to it, where it is named in the mushaf, and the books its hadiths come from.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-topic-detail',
  imports: [LoadErrorComponent, RouterLink, TranslatePipe, ListSearchComponent, TopicMushafComponent, TopicPassageComponent],
  templateUrl: './topic-detail.html',
  styleUrl: './topic-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopicDetailComponent {
  /** The subject's code, from the route (`/topics/:topic`). */
  readonly topic = input.required<string>();

  /** The subjects. */
  private readonly service = inject(TopicService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The names of the subjects in the interface language. */
  private readonly translate = inject(TranslateService);

  /** The stations opened before. */
  private readonly progress = inject(TopicProgressService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The subject. */
  protected readonly data = injectQuery(() => ({
    queryKey: ['topic', this.topic()],
    queryFn: () => this.service.getTopic(this.topic()),
    staleTime: 60 * 60 * 1000,
  }));

  /** What is typed in the search box; empty again in another subject. */
  protected readonly query = linkedSignal({ source: this.topic, computation: () => '' });

  /** The stations whose title answers the search. */
  protected readonly stations = computed(() => (this.data.data()?.stations ?? []).filter((s) => matchesSearch(s.title, this.query())));

  /** The places of the stations opened. */
  protected readonly opened = computed(() => new Set(this.progress.opened()[this.topic()] ?? []));

  /** The first station not opened yet, or the first of all when the path is finished. */
  protected readonly next = computed(() => {
    const stations = this.data.data()?.stations ?? [];
    return stations.find((s) => !this.opened().has(s.position)) ?? stations[0];
  });

  /** The most hadiths of one book: the longest bar. */
  private readonly most = computed(() => Math.max(1, ...(this.data.data()?.books ?? []).map((b) => b.hadiths)));

  /** The branch to the linked subjects: its height, and a line to each. */
  protected readonly branch = computed(() => {
    const links = this.data.data()?.links ?? [];
    const height = ROW * links.length;
    return {
      height,
      lines: links.map((_, i) => `M70 ${height / 2} C30 ${height / 2} 40 ${ROW * (i + 0.5)} 0 ${ROW * (i + 0.5)}`),
    };
  });

  /** Gives the page its title and its answer to an address that does not exist. */
  constructor() {
    describePage({ name: () => (this.data.data() ? this.name(this.data.data()!.topic) : null), error: () => this.data.error() });
  }

  /**
   * A subject's name in the interface language, or its Arabic name.
   *
   * @param topic the subject
   * @returns the name
   */
  protected name(topic: DtoTopicSummary): string {
    const found: string = this.translate.instant(topicKey(topic));
    return found === topicKey(topic) ? topic.nameAr : found;
  }

  /**
   * A book's title in the interface's writing.
   *
   * @param book the book
   * @returns the title
   */
  protected title(book: DtoTopicBook): string {
    return chosenTitle(book.titleAr, book.titleEn, this.lang()).text;
  }

  /**
   * The titles of a station's books, each once.
   *
   * @param books the books
   * @returns the titles
   */
  protected titles(books: readonly DtoTopicBook[]): string {
    return books.map((b) => this.title(b)).join(' · ');
  }

  /**
   * The length of a book's bar.
   *
   * @param book the book
   * @returns a part of the whole, in hundredths
   */
  protected share(book: DtoTopicBook): number {
    return Math.max(2, (book.hadiths / this.most()) * 100);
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
