import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { BookMapsComponent, MappedChapter } from '@component/books/book-maps';
import { listOf } from '@component/books/book-items';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { ButtonComponent } from '@shared/component/general/button/button';
import { DtoTopicScholarPlace, DtoTopicSummary } from '@shared/schema/response/topic';
import { TopicService } from '@shared/service/integration/topic/topic.service';
import { describePage } from '@shared/service/page-head.service';
import { SettingsService } from '@shared/service/settings.service';
import { TopicProgressService } from '@shared/service/topic-progress.service';
import { localNumber } from '@shared/utils/quran-text';
import { HadithChaptersComponent } from './hadith-chapters';
import { TopicPassageComponent } from './topic-passage';
import { topicKey } from './topic-texts';

/** How many ayahs of the explanation's list are shown before the visitor asks for all. */
const FIRST_AYAHS = 3;

/** A scholar's book with its places on the station. */
interface ScholarBook {
  /** Its code. */
  readonly book: DtoTopicScholarPlace['book'];
  /** Its name in the address of its chapters (`?list=`). */
  readonly list: string;
  /** Its title and its author. */
  readonly title: string;
  /** Its chapters, or the texts of them that are meant, in its order. */
  readonly places: readonly DtoTopicScholarPlace[];
  /** Its chapters, each once. */
  readonly chapters: readonly MappedChapter[];
}

/**
 * A station of a subject (F54): the ayahs and their explanation first, then the chapters of the books of hadith, each
 * with the book's own title and opening words ({@link HadithChaptersComponent}). Then the chapters of the scholars' books, by their titles, each
 * opening in its book (`/books`), at the texts meant when it is not the whole chapter, their first words under its title; with the maps of those that have one ({@link BookMapsComponent}). Every word is the book's (AGENTS.md §6.10).
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-topic-station',
  imports: [LoadErrorComponent, RouterLink, TranslatePipe, ButtonComponent, BookMapsComponent, HadithChaptersComponent, TopicPassageComponent],
  templateUrl: './topic-station.html',
  styleUrl: './topic-station.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopicStationComponent {
  /** The subject's code, from the route (`/topics/:topic/:station`). */
  readonly topic = input.required<string>();

  /** The station's place, from 1. */
  readonly station = input.required<string>();

  /** The subjects. */
  private readonly service = inject(TopicService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The names of the subjects in the interface language. */
  private readonly translate = inject(TranslateService);

  /** The stations opened. */
  private readonly progress = inject(TopicProgressService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The station. */
  protected readonly data = injectQuery(() => ({
    queryKey: ['topic-station', this.topic(), this.station()],
    queryFn: () => this.service.getStation(this.topic(), this.station()),
    staleTime: 60 * 60 * 1000,
  }));

  /** Whether all the ayahs of the explanation's list are shown. */
  protected readonly allAyahs = linkedSignal<string, boolean>({ source: () => this.topic() + this.station(), computation: () => false });

  /** The ayahs of the explanation's list shown now. */
  protected readonly explained = computed(() => {
    const all = this.data.data()?.explained ?? [];
    return this.allAyahs() ? all : all.slice(0, FIRST_AYAHS);
  });

  /** The scholars' books with their chapters here, in the backend's order; a book this version does not know is left out. */
  protected readonly scholars = computed<readonly ScholarBook[]>(() => {
    const all = this.data.data()?.scholars ?? [];
    return [...new Set(all.map((c) => c.book))].flatMap((book) => {
      const list = listOf(book);
      const places = all.filter((c) => c.book === book);
      const chapters = places.filter((c, i) => places.findIndex((o) => o.number === c.number) === i);
      return list ? [{ book, list, title: `${places[0].bookTitle} — ${places[0].author}`, places, chapters }] : [];
    });
  });

  /** The places of the stations opened. */
  protected readonly opened = computed(() => new Set(this.progress.opened()[this.topic()] ?? []));

  /** Remembers the station once its texts are here. */
  constructor() {
    describePage({ name: () => this.data.data()?.title, error: () => this.data.error() });
    effect(() => {
      const d = this.data.data();
      if (d) {
        untracked(() => this.progress.open(d.topic.code, d.position));
      }
    });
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
   * A number in the interface language.
   *
   * @param n the number
   * @returns the number, formatted
   */
  protected num(n: number): string {
    return localNumber(n, this.lang());
  }
}
