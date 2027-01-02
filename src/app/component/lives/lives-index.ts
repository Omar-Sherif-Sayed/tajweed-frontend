import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { placeLink, SHELVES } from '@component/books/library';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { ListSearchComponent } from '@shared/component/general/list-search/list-search';
import { DtoLifePart, LifePartName } from '@shared/schema/response/life';
import { BookPlaceService } from '@shared/service/book-place.service';
import { LifeService } from '@shared/service/integration/life/life.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';
import { CaliphBandComponent } from './caliph-band';
import { injectGroupNames } from './life-texts';
import { StageBarsComponent } from './stage-bars';

/** How many scholars are named before the page of all of them. */
const SCHOLARS = 14;

/** The books of this section: where the visitor stopped in one of them is offered first. */
const BOOKS = ['SIRA_IBN_HISHAM', 'ZAD_MAAD', 'QISAS_ANBIYA', 'TARIKH_KHULAFA', ...Object.values(SHELVES.find((s) => s.title === 'books.biographies')!.books)];

/** «السير»: its five parts in their order on one line, each with a drawing or the names it holds. */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-lives-index',
  imports: [LoadErrorComponent, RouterLink, TranslatePipe, CaliphBandComponent, ListSearchComponent, StageBarsComponent],
  templateUrl: './lives-index.html',
  styleUrl: './lives-index.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LivesIndexComponent {
  /** The Lives. */
  private readonly service = inject(LifeService);

  /** Where the visitor stopped in the books. */
  private readonly places = inject(BookPlaceService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The groups' names. */
  protected readonly names = injectGroupNames();

  /** Every life. */
  protected readonly data = injectQuery(() => ({
    queryKey: ['lives'],
    queryFn: () => this.service.getLives(),
    staleTime: 60 * 60 * 1000,
  }));

  /** What is typed in the search box. */
  protected readonly query = signal('');

  /** The names of every part that answer the search, or null without one. */
  protected readonly found = computed(() => {
    const q = this.query().trim();
    const parts = this.data.data()?.parts ?? [];
    return q ? parts.flatMap((p) => p.lives.filter((l) => l.code !== 'muhammad' && matchesSearch(l.nameAr, q)).map((l) => ({ part: p.part, code: l.code, name: l.nameAr }))) : null;
  });

  /** The chapter the visitor stopped at, or null. */
  protected readonly last = computed(() => {
    const place = this.places.recent().find((p) => BOOKS.includes(p.book));
    return place ? { title: place.title, link: placeLink(place) } : null;
  });

  /** What the page shows of the parts. */
  protected readonly parts = computed(() => {
    const part = (name: LifePartName): DtoLifePart => this.data.data()?.parts.find((p) => p.part === name) ?? { part: name, groups: [], lives: [] };
    const companions = part('companions');
    const scholars = part('scholars');
    return {
      prophets: part('prophets').lives.filter((l) => l.code !== 'muhammad'),
      stages: part('seerah').groups.filter((g) => g.chapterFrom !== null),
      caliphs: companions.lives.filter((l) => l.groups.includes('caliphs')),
      companions,
      groups: companions.groups.map((g) => ({ group: g, lives: companions.lives.filter((l) => l.groups.includes(g.code)).length })),
      scholars,
      writers: scholars.lives.filter((l) => l.books.length > 0).slice(0, SCHOLARS),
    };
  });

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
