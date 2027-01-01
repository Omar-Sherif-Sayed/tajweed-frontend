import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { chosenTitle } from './hadith-titles';

/** The six books, in their known order. */
const SIX_BOOKS = ['bukhari', 'muslim', 'abudawud', 'tirmidhi', 'nasai', 'ibnmajah'];

/** The books of hadith as a list: the six books, then the others, each with the number of its hadiths. */
@Component({
  selector: 'tj-hadith-books',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink],
  templateUrl: './hadith-books.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HadithBooksComponent {
  /** The hadiths. */
  private readonly hadith = inject(HadithService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The collections. */
  protected readonly collections = injectQuery(() => ({
    queryKey: ['hadith-collections'],
    queryFn: () => this.hadith.getCollections(),
    staleTime: 60 * 60 * 1000,
  }));

  /** The six books and the others, each with its title in the interface language. */
  protected readonly groups = computed(() => {
    const all = (this.collections.data()?.collections ?? []).map((c) => ({
      name: c.name,
      title: chosenTitle(c.titleAr, c.titleEn, this.lang()),
      count: c.hadithCount,
    }));
    return [
      { label: 'hadith.sixBooks', books: SIX_BOOKS.flatMap((name) => all.filter((c) => c.name === name)) },
      { label: 'hadith.otherBooks', books: all.filter((c) => !SIX_BOOKS.includes(c.name)) },
    ].filter((g) => g.books.length);
  });

  /** The books that are not sunnah.com's, for their licence; empty when there is none. */
  protected readonly own = computed(() =>
    (this.collections.data()?.collections ?? []).filter((c) => c.edition).map((c) => `«${c.titleAr}»`).join('، '),
  );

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
