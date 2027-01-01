import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { HadithCardComponent } from '@component/hadith/hadith-card';
import { chosenTitle } from '@component/hadith/hadith-titles';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { SettingsService } from '@shared/service/settings.service';
import { matchesSearch } from '@shared/utils/search-key';

/**
 * The Names of Allah as the narrations of al-Tirmidhi and Ibn Majah list them (F39; the author, 2026-12-26: more than one
 * book): the Names in each book's order, and under them the hadith whole, with its grades and what the book says of it.
 * The Names are not numbered: the hadiths do not number them.
 */
@Component({
  selector: 'tj-name-lists',
  imports: [LoadErrorComponent, TranslatePipe, HadithCardComponent],
  templateUrl: './name-lists.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NameListsComponent {
  /** The collection whose list is shown, or `all`. */
  readonly book = input.required<string>();

  /** What the visitor typed. */
  readonly query = input('');

  /** The hadiths. */
  private readonly hadith = inject(HadithService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The lists. */
  protected readonly lists = injectQuery(() => ({
    queryKey: ['name-lists'],
    queryFn: () => this.hadith.getNameLists(),
    staleTime: 24 * 60 * 60 * 1000,
  }));

  /** The lists shown, each with the Names that match the search. */
  protected readonly shown = computed(() => {
    const data = this.lists.data();
    return (data?.lists ?? [])
      .filter((l) => this.book() === 'all' || l.source.place.collection === this.book())
      .map((l) => ({
        collection: l.source.place.collection,
        title: chosenTitle(l.source.place.titleAr, l.source.place.titleEn, this.settings.preferences().lang),
        names: l.names.filter((n) => matchesSearch(n, this.query())),
        sources: [l.source, ...l.alsoIn],
        credit: data!.credit,
      }));
  });
}
