import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { TopicPassageComponent } from '@component/topics/topic-passage';
import { injectSurahNames } from '@component/topics/topic-texts';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { ChoiceComponent } from '@shared/component/general/choice/choice';
import { ListSearchComponent } from '@shared/component/general/list-search/list-search';
import { DtoLifeLink } from '@shared/schema/response/life';
import { LifeService } from '@shared/service/integration/life/life.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';
import { LifeChaptersComponent } from './life-chapters';
import { timesNamed } from './life-texts';
import { SurahStripComponent } from './surah-strip';

/** A prophet with those an ayah joins to him. */
interface Kin {
  /** His code. */
  readonly code: string;
  /** His name. */
  readonly name: string;
  /** The others, each with the ayah that says it. */
  readonly others: readonly Joined[];
}

/** One whom an ayah joins to a prophet. */
interface Joined {
  /** The kinship with its ayah. */
  readonly link: DtoLifeLink;
  /** The other, with his own. */
  readonly kin: Kin;
}

/** The prophets the Quran names (F20): where each one's name stands in the mushaf, the kinships the Quran states with their ayahs, and the other chapters of Ibn Kathir. */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-prophets-index',
  imports: [LoadErrorComponent, NgTemplateOutlet, RouterLink, TranslatePipe, ChoiceComponent, LifeChaptersComponent, ListSearchComponent, SurahStripComponent, TopicPassageComponent],
  templateUrl: './prophets-index.html',
  styleUrl: './prophets-index.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProphetsIndexComponent {
  /** The Lives. */
  private readonly service = inject(LifeService);

  /** The part. */
  protected readonly data = injectQuery(() => ({
    queryKey: ['lives', 'prophets'],
    queryFn: () => this.service.getPart('prophets'),
    staleTime: 60 * 60 * 1000,
  }));

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The surahs' names. */
  protected readonly surahOf = injectSurahNames();

  /** What is typed in the search box. */
  protected readonly query = signal('');

  /** The prophets whose name answers the search, each with the times it stands in the Quran. */
  protected readonly prophets = computed(() => (this.data.data()?.part.lives ?? []).filter((l) => matchesSearch(l.nameAr, this.query())).map((life) => ({ life, times: timesNamed(life) })));

  /** The kinships, from those who are no one's son or brother in the list; the longest first. */
  protected readonly kin = computed<readonly Kin[]>(() => {
    const links = this.data.data()?.links ?? [];
    const of = (code: string, name: string): Kin => ({
      code,
      name,
      others: links.filter((l) => l.life === code).map((link) => ({ link, kin: of(link.linked, link.linkedName) })),
    });
    const size = (k: Kin): number => 1 + k.others.reduce((n, o) => n + size(o.kin), 0);
    const roots = [...new Map(links.filter((l) => !links.some((o) => o.linked === l.life)).map((l) => [l.life, l.lifeName]))];
    return roots.map(([code, name]) => of(code, name)).sort((a, b) => size(b) - size(a));
  });

  /** The kinship whose ayah is shown: the first until the visitor presses another. */
  protected readonly chosen = linkedSignal(() => this.data.data()?.links[0] ?? null);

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
