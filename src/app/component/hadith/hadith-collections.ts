import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectInfiniteQuery, injectQuery } from '@tanstack/angular-query-experimental';
import { DtoCollectionHadith, DtoCollectionHadithText } from '@shared/schema/response/hadith';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';

/**
 * The books of hadith (F13) from sunnah.com: the collections (`/hadith/collections`), the books of one
 * (`…/:name`), and the hadiths of a book (`…/:name/:book`). Every hadith is shown as sunnah.com gives it — the Arabic,
 * and for an interface in another language the English beside it — with every grade and the scholar who gave it, and
 * a link to its page on sunnah.com. Every screen names sunnah.com.
 */
@Component({
  selector: 'tj-hadith-collections',
  imports: [TranslatePipe, RouterLink],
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
}
