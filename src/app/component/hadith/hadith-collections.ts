import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectInfiniteQuery, injectQuery } from '@tanstack/angular-query-experimental';
import { TextToolbarComponent } from '@shared/component/business/text-toolbar/text-toolbar';
import { TashkeelHtmlPipe, TashkeelPipe } from '@shared/pipes/tashkeel.pipe';
import { DtoCollectionHadith, DtoCollectionHadithText } from '@shared/schema/response/hadith';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { LocalDigitsPipe } from '@shared/pipes/local-digits.pipe';
import { SettingsService } from '@shared/service/settings.service';
import { TextDisplayService } from '@shared/service/text-display.service';
import { localNumber } from '@shared/utils/quran-text';
import { ButtonComponent } from '@shared/component/general/button/button';

/**
 * The books of hadith (F13) from sunnah.com: the collections (`/hadith/collections`), the books of one
 * (`…/:name`), and the hadiths of a book (`…/:name/:book`). Every hadith is shown as sunnah.com gives it — the Arabic,
 * and for an interface in another language the English beside it — with every grade and the scholar who gave it, and
 * a link to its page on sunnah.com. Every screen names sunnah.com. Each hadith has the text tools; its Arabic can be
 * shown without sunnah.com's `[quran]` markup tags; the tashkeel switch waits for the Quran in them to be marked.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-hadith-collections',
  imports: [LocalDigitsPipe, TranslatePipe, RouterLink, TextToolbarComponent, TashkeelHtmlPipe, TashkeelPipe, ButtonComponent],
  templateUrl: './hadith-collections.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HadithCollectionsComponent {
  /** The collection opened, from the URL. */
  readonly name = input<string>();

  /** The book opened, from the URL. */
  readonly book = input<string>();

  /** The backend's hadith area. */
  private readonly hadith = inject(HadithService);

  /** The interface language. */
  protected readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The collections (when none is opened). */
  protected readonly collections = injectQuery(() => ({
    queryKey: ['hadith-collections'],
    queryFn: () => this.hadith.getCollections(),
    staleTime: 60 * 60 * 1000,
    enabled: !this.name(),
  }));

  /** The books of the collection opened (when no book is opened). */
  protected readonly books = injectQuery(() => ({
    queryKey: ['hadith-collection-books', this.name()],
    queryFn: () => this.hadith.getCollectionBooks(this.name()!),
    staleTime: 60 * 60 * 1000,
    enabled: !!this.name() && !this.book(),
  }));

  /** The hadiths of the book opened, page after page. */
  protected readonly hadiths = injectInfiniteQuery(() => ({
    queryKey: ['hadith-collection-hadiths', this.name(), this.book()],
    queryFn: ({ pageParam }) => this.hadith.getCollectionHadiths(this.name()!, this.book()!, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => ((last.page + 1) * last.size < last.total ? last.page + 1 : undefined),
    staleTime: 60 * 60 * 1000,
    enabled: !!this.name() && !!this.book(),
  }));

  /** The first page of the book opened (for its titles and credit). */
  protected readonly bookPage = computed(() => this.hadiths.data()?.pages[0] ?? null);

  /**
   * A title in the interface language: the Arabic one for Arabic, otherwise the English one; the other when missing.
   *
   * @param ar the Arabic title
   * @param en the English title
   * @returns the title to show
   */
  protected title(ar: string | null, en: string | null): string {
    return (this.lang() === 'ar' ? (ar ?? en) : (en ?? ar)) ?? '';
  }

  /**
   * The language of the title {@link title} gives.
   *
   * @param ar the Arabic title
   * @param en the English title
   * @returns its language code
   */
  protected titleLang(ar: string | null, en: string | null): string {
    return this.lang() === 'ar' ? (ar ? 'ar' : 'en') : en ? 'en' : 'ar';
  }

  /**
   * The texts of a hadith to show: the Arabic always; the others only for an interface not in Arabic.
   *
   * @param h the hadith
   * @returns its texts, Arabic first
   */
  protected texts(h: DtoCollectionHadith): readonly DtoCollectionHadithText[] {
    return this.lang() === 'ar' ? h.texts.filter((t) => t.language === 'ar') : h.texts;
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

  /** How the visitor reads the texts: the tashkeel and the size. */
  protected readonly display = inject(TextDisplayService);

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
   * A hadith as copied or shared: its texts as sunnah.com gives them, the Arabic first.
   *
   * @param h the hadith
   * @returns the texts, one after the other
   */
  protected copyText(h: DtoCollectionHadith): string {
    return this.texts(h)
      .map((t) => t.body)
      .join('<p></p>');
  }

  /**
   * The source under a copied hadith: the collection, the book, the number, its grades and its page on sunnah.com.
   *
   * @param h the hadith
   * @returns the source lines
   */
  protected copySource(h: DtoCollectionHadith): string {
    const first = this.bookPage();
    const where = first ? `${this.title(first.collection.titleAr, first.collection.titleEn)} · ${this.title(first.book.nameAr, first.book.nameEn)} · ${h.number}` : h.number;
    const grades = this.texts(h)
      .flatMap((t) => t.grades)
      .map((g) => (g.gradedBy ? `${g.grade} — ${g.gradedBy}` : g.grade));
    return [where, ...grades, h.sourceUrl].join('\n');
  }
}
