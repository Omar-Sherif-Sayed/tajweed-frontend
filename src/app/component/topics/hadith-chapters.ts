import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { HadithCardComponent } from '@component/hadith/hadith-card';
import { gradedWeak } from '@component/hadith/hadith-grades';
import { chosenTitle } from '@component/hadith/hadith-titles';
import { ButtonComponent } from '@shared/component/general/button/button';
import { DtoHadithChapter, DtoHadithChapterText } from '@shared/schema/response/topic';
import { SettingsService } from '@shared/service/settings.service';
import { TextDisplayService } from '@shared/service/text-display.service';
import { localNumber } from '@shared/utils/quran-text';
import { displayHtml, plainText } from '@shared/utils/tashkeel';
import { hadithLength, LONG_TEXT, ShownChapter } from './topic-texts';

/**
 * Chapters of the books of hadith, each with the book's own title and opening words: of a station of a subject (F54), or of a life
 * («السير»). One hadith of each chapter is shown first: the one its author put first, not one of our choosing (the shortest is often a
 * chain alone, «بهذا الإسناد مثله»). A hadith its source graded weak stands behind a button with its grade.
 */
@Component({
  selector: 'tj-hadith-chapters',
  imports: [TranslatePipe, ButtonComponent, HadithCardComponent],
  templateUrl: './hadith-chapters.html',
  styleUrl: './hadith-chapters.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HadithChaptersComponent {
  /** The chapters, whole. */
  readonly chapters = input.required<readonly DtoHadithChapter[]>();

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** How the visitor reads the texts: the tashkeel and the size. */
  protected readonly display = inject(TextDisplayService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Whether every text is shown, or one of each chapter; other chapters start with one. */
  protected readonly every = linkedSignal<readonly DtoHadithChapter[], boolean>({ source: () => this.chapters(), computation: () => false });

  /** The chapters without the weak hadiths; one that has neither a hadith nor opening words left is not shown. */
  private readonly accepted = computed<readonly ShownChapter[]>(() =>
    this.chapters()
      .map((chapter) => ({ chapter, hadiths: chapter.hadiths.filter((h) => !gradedWeak(h.texts)) }))
      .filter((c) => c.hadiths.length > 0 || c.chapter.texts.some((t) => t.intro)),
  );

  /** The chapters as shown: whole, or with the first hadith of each. */
  protected readonly shown = computed<readonly ShownChapter[]>(() =>
    this.every() ? this.accepted() : this.accepted().map((c) => ({ ...c, hadiths: c.hadiths.slice(0, 1) })),
  );

  /** The hadiths that are not weak, in all. */
  protected readonly total = computed(() => this.accepted().reduce((n, c) => n + c.hadiths.length, 0));

  /** Whether some chapter has more than one of them. */
  protected readonly more = computed(() => this.accepted().some((c) => c.hadiths.length > 1));

  /** The weak hadiths with their places. */
  protected readonly weak = computed(() =>
    this.chapters().flatMap(({ place, hadiths }) => hadiths.filter((h) => gradedWeak(h.texts)).map((hadith) => ({ place, hadith }))),
  );

  /** The length above which a text opens with its first lines. */
  protected readonly long = LONG_TEXT;

  /** The length of a hadith. */
  protected readonly lengthOf = hadithLength;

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
