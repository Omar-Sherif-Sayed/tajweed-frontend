import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { listOf } from '@component/duas/dua-items';
import { HadithCardComponent } from '@component/hadith/hadith-card';
import { gradedWeak } from '@component/hadith/hadith-grades';
import { chosenTitle } from '@component/hadith/hadith-titles';
import { ButtonComponent } from '@shared/component/general/button/button';
import { DtoHadithChapter, DtoHadithChapterText, DtoTopicScholarChapter, DtoTopicSummary } from '@shared/schema/response/topic';
import { TopicService } from '@shared/service/integration/topic/topic.service';
import { SettingsService } from '@shared/service/settings.service';
import { TextDisplayService } from '@shared/service/text-display.service';
import { TopicProgressService } from '@shared/service/topic-progress.service';
import { localNumber } from '@shared/utils/quran-text';
import { displayHtml, plainText } from '@shared/utils/tashkeel';
import { TopicPassageComponent } from './topic-passage';
import { hadithLength, LONG_TEXT, ShownChapter, topicKey } from './topic-texts';

/** How many ayahs of the explanation's list are shown before the visitor asks for all. */
const FIRST_AYAHS = 3;

/** A scholar's book with its chapters on the station. */
interface ScholarBook {
  /** Its name in the address of its chapters (`?list=`). */
  readonly list: string;
  /** Its title and its author. */
  readonly title: string;
  /** Its chapters, in its order. */
  readonly chapters: readonly DtoTopicScholarChapter[];
}

/**
 * A station of a subject (F54): the ayahs and their explanation first, then the chapters of the books of hadith, each
 * with the book's own title and opening words. One hadith of each chapter is shown first: the one its author put first,
 * not one of our choosing (the shortest is often a chain alone, «بهذا الإسناد مثله»). A hadith
 * its source graded weak stands behind a button with its grade. Then the chapters of the scholars' books, by their titles, each
 * opening in its book (`/books`). Every word is the book's (AGENTS.md §6.10).
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-topic-station',
  imports: [RouterLink, TranslatePipe, ButtonComponent, HadithCardComponent, TopicPassageComponent],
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

  /** How the visitor reads the texts: the tashkeel and the size. */
  protected readonly display = inject(TextDisplayService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The station. */
  protected readonly data = injectQuery(() => ({
    queryKey: ['topic-station', this.topic(), this.station()],
    queryFn: () => this.service.getStation(this.topic(), this.station()),
    staleTime: 60 * 60 * 1000,
  }));

  /** Whether every text is shown, or one of each chapter; a new station starts with one. */
  protected readonly every = linkedSignal<string, boolean>({ source: () => this.topic() + this.station(), computation: () => false });

  /** Whether all the ayahs of the explanation's list are shown. */
  protected readonly allAyahs = linkedSignal<string, boolean>({ source: () => this.topic() + this.station(), computation: () => false });

  /** The ayahs of the explanation's list shown now. */
  protected readonly explained = computed(() => {
    const all = this.data.data()?.explained ?? [];
    return this.allAyahs() ? all : all.slice(0, FIRST_AYAHS);
  });

  /** The chapters without the weak hadiths; one that has neither a hadith nor opening words left is not shown. */
  private readonly accepted = computed<readonly ShownChapter[]>(() =>
    (this.data.data()?.chapters ?? [])
      .map((chapter) => ({ chapter, hadiths: chapter.hadiths.filter((h) => !gradedWeak(h.texts)) }))
      .filter((c) => c.hadiths.length > 0 || c.chapter.texts.some((t) => t.intro)),
  );

  /** The chapters as shown: whole, or with the first hadith of each. */
  protected readonly chapters = computed<readonly ShownChapter[]>(() =>
    this.every() ? this.accepted() : this.accepted().map((c) => ({ ...c, hadiths: c.hadiths.slice(0, 1) })),
  );

  /** The hadiths that are not weak, in all. */
  protected readonly total = computed(() => this.accepted().reduce((n, c) => n + c.hadiths.length, 0));

  /** Whether some chapter has more than one of them. */
  protected readonly more = computed(() => this.accepted().some((c) => c.hadiths.length > 1));

  /** The weak hadiths with their places. */
  protected readonly weak = computed(() =>
    (this.data.data()?.chapters ?? []).flatMap(({ place, hadiths }) => hadiths.filter((h) => gradedWeak(h.texts)).map((hadith) => ({ place, hadith }))),
  );

  /** The scholars' books with their chapters here, in the backend's order; a book this version does not know is left out. */
  protected readonly scholars = computed<readonly ScholarBook[]>(() => {
    const all = this.data.data()?.scholars ?? [];
    return [...new Set(all.map((c) => c.book))].flatMap((book) => {
      const list = listOf(book);
      const chapters = all.filter((c) => c.book === book);
      return list ? [{ list, title: `${chapters[0].bookTitle} — ${chapters[0].author}`, chapters }] : [];
    });
  });

  /** The places of the stations opened. */
  protected readonly opened = computed(() => new Set(this.progress.opened()[this.topic()] ?? []));

  /** The length above which a text opens with its first lines. */
  protected readonly long = LONG_TEXT;

  /** The length of a hadith. */
  protected readonly lengthOf = hadithLength;

  /** Remembers the station once its texts are here. */
  constructor() {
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
   * The book of a chapter.
   *
   * @param chapter the chapter
   * @returns its title and language
   */
  protected book(chapter: DtoHadithChapter) {
    return chosenTitle(chapter.place.titleAr, chapter.place.titleEn, this.lang());
  }

  /**
   * A chapter's title in the interface's writing, without the source's links.
   *
   * @param chapter the chapter
   * @returns the title and its language
   */
  protected title(chapter: DtoHadithChapter) {
    const of = (language: string) => {
      const title = chapter.texts.find((t) => t.language === language)?.title;
      return title ? plainText(displayHtml(title, language !== 'ar' || this.display.shown('hadith'))) : null;
    };
    return chosenTitle(of('ar'), of('en'), this.lang());
  }

  /**
   * The opening words of a chapter: the Arabic, and the other language beside it for an interface not in Arabic.
   *
   * @param chapter the chapter
   * @returns the texts that have such words
   */
  protected intros(chapter: DtoHadithChapter): readonly DtoHadithChapterText[] {
    return chapter.texts.filter((t) => t.intro && (t.language === 'ar' || this.lang() !== 'ar'));
  }

  /**
   * The opening words as shown: the source's links to another site taken off, their words kept.
   *
   * @param text the words of one language
   * @returns HTML; Angular still sanitises it
   */
  protected intro(text: DtoHadithChapterText): string {
    return displayHtml((text.intro ?? '').replace(/<\/?a\b[^>]*>/gi, ''), text.language !== 'ar' || this.display.shown('hadith'));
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
