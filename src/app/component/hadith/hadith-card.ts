import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { BookTextComponent } from '@shared/component/business/book-text/book-text';
import { TextToolbarComponent } from '@shared/component/business/text-toolbar/text-toolbar';
import { ButtonComponent } from '@shared/component/general/button/button';
import { LocalDigitsPipe } from '@shared/pipes/local-digits.pipe';
import { TashkeelPipe } from '@shared/pipes/tashkeel.pipe';
import { DtoBookText } from '@shared/schema/response/text';
import { DtoCollectionHadith, DtoCollectionHadithText, DtoHadithPlace } from '@shared/schema/response/hadith';
import { SettingsService } from '@shared/service/settings.service';
import { TextDisplayService } from '@shared/service/text-display.service';
import { bookPlainText } from '@shared/utils/book-text';
import { markFound } from '@shared/utils/highlight';
import { displayHtml } from '@shared/utils/tashkeel';
import { HadithExplanationsComponent } from './hadith-explanations';
import { gradesBesideEnglish } from './hadith-grades';
import { chosenTitle } from './hadith-titles';

/**
 * One hadith of a collection, whole. Of a book of its own edition: its Arabic text, plain, the Quran in it from the mushaf's
 * text, its number and page as printed, and no grade, since the book gives none. Of sunnah.com, as sunnah.com gives it: the Arabic, and for an interface in another
 * language the English beside it, with every grade and the scholar who gave it, its text tools and its page there. In a
 * search it also says where it stands, and the words found are tinted. A grade given only beside the English is shown
 * under the Arabic alone too. What the books say of it opens under it, when one does.
 */
@Component({
  selector: 'tj-hadith-card',
  imports: [BookTextComponent, ButtonComponent, HadithExplanationsComponent, LocalDigitsPipe, TranslatePipe, RouterLink, TextToolbarComponent, TashkeelPipe],
  templateUrl: './hadith-card.html',
  styleUrl: './hadith-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HadithCardComponent {
  /** The hadith. */
  readonly hadith = input.required<DtoCollectionHadith>();

  /** Its collection and book. */
  readonly place = input.required<DtoHadithPlace>();

  /** The search that found it, or nothing in a book's own list. */
  readonly query = input('');

  /** Whether it says where it stands without a search. */
  readonly placed = input(false);

  /** Whether each text says its chapter's title; off where the page says it above. */
  readonly titled = input(true);

  /** Whether a long text opens with its first lines only, the rest at the visitor's press. */
  readonly folding = input(false);

  /** Whether the visitor opened the whole of a long text. */
  protected readonly unfolded = signal(false);

  /** Whether only the first lines are shown. */
  protected readonly folded = computed(() => this.folding() && !this.unfolded());

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** How the visitor reads the texts: the tashkeel and the size. */
  protected readonly display = inject(TextDisplayService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The texts to show: the Arabic always; the others only for an interface not in Arabic. */
  protected readonly texts = computed<readonly DtoCollectionHadithText[]>(() =>
    this.lang() === 'ar' ? this.hadith().texts.filter((t) => t.language === 'ar') : this.hadith().texts,
  );

  /** The text of a book of its own edition, with its Quran passages; null for sunnah.com's hadiths. */
  protected readonly printed = computed<DtoBookText | null>(() => {
    const t = this.hadith().texts.find((x) => x.quran);
    return t ? { text: t.body, footnotes: [], quran: t.quran!, quranWording: false } : null;
  });

  /** The grades the Arabic text shown alone would lack. */
  protected readonly otherGrades = computed(() => (this.lang() === 'ar' ? gradesBesideEnglish(this.hadith().texts) : []));

  /** The collection and the book: «صحيح البخاري · كتاب الإيمان». */
  protected readonly placeName = computed(() => {
    const p = this.place();
    return [chosenTitle(p.titleAr, p.titleEn, this.lang()).text, chosenTitle(p.book.nameAr, p.book.nameEn, this.lang()).text]
      .filter((x) => x)
      .join(' · ');
  });

  /** The language of {@link placeName}. */
  protected readonly placeLang = computed(() => chosenTitle(this.place().titleAr, this.place().titleEn, this.lang()).lang);

  /** The hadith as copied or shared: its texts, the Arabic first. */
  protected readonly copyText = computed(() => {
    const own = this.printed();
    return own ? bookPlainText(own) : this.texts().map((t) => t.body).join('<p></p>');
  });

  /** The source under a copied hadith: the collection, the book, the number, its grades and its address. */
  protected readonly copySource = computed(() => {
    const grades = [...this.texts().flatMap((t) => t.grades), ...this.otherGrades()]
      .map((g) => (g.gradedBy ? `${g.grade} — ${g.gradedBy}` : g.grade));
    return [[this.placeName(), this.hadith().number].filter((x) => x).join(' · '), ...grades, this.hadith().sourceUrl].join('\n');
  });

  /**
   * Whether a text keeps its tashkeel: the English always; the Arabic follows the hadith section's switch.
   *
   * @param language the text's language
   * @returns whether the marks are shown
   */
  protected marks(language: string): boolean {
    return language !== 'ar' || this.display.shown('hadith');
  }

  /**
   * A chapter's title of sunnah.com as shown: HTML like its texts, with a link on an ayah it names (Angular still sanitises it).
   *
   * @param html the title as received
   * @param language its language
   * @returns its HTML, with or without its tashkeel
   */
  protected title(html: string, language: string): string {
    return displayHtml(html, this.marks(language));
  }

  /**
   * A text as shown: with or without its tashkeel, the words found tinted (Angular still sanitises it).
   *
   * @param t the text
   * @returns its HTML
   */
  protected body(t: DtoCollectionHadithText): string {
    return markFound(displayHtml(t.body, this.marks(t.language)), this.query());
  }
}
