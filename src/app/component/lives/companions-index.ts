import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { HadithCardComponent } from '@component/hadith/hadith-card';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { ChoiceComponent } from '@shared/component/general/choice/choice';
import { ListSearchComponent } from '@shared/component/general/list-search/list-search';
import { LifeService } from '@shared/service/integration/life/life.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';
import { LifeChaptersComponent } from './life-chapters';
import { injectGroupNames } from './life-texts';

/** The chapter of Ibn Hisham that names the mothers of the believers. */
const MOTHERS = 260;

/** The chapters of Ibn Hisham that name the people of a group. */
const NAMED_IN: Readonly<Record<string, readonly number[]>> = { mothers: [MOTHERS], badr: [147, 148], uhud: [163] };

/** The Companions (F21): their names with a search and their groups, a group with the hadith or the chapter it is known by, and the lists of Badr and al-Aqabah as Ibn Hisham gives them. */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-companions-index',
  imports: [LoadErrorComponent, RouterLink, TranslatePipe, ChoiceComponent, HadithCardComponent, LifeChaptersComponent, ListSearchComponent],
  templateUrl: './companions-index.html',
  styleUrl: './companions-index.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompanionsIndexComponent {
  /** The group the address asks for (`?group=`). */
  readonly group = input<string>();

  /** The Lives. */
  private readonly service = inject(LifeService);

  /** The part. */
  protected readonly data = injectQuery(() => ({
    queryKey: ['lives', 'companions'],
    queryFn: () => this.service.getPart('companions'),
    staleTime: 60 * 60 * 1000,
  }));

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The groups' names. */
  protected readonly names = injectGroupNames();

  /** The group shown, or an empty text for every name. */
  protected readonly shown = linkedSignal(() => this.group() ?? '');

  /** What is typed in the search box. */
  protected readonly query = signal('');

  /** The names that answer; every name together is in the order of the letters, a group in its own. */
  protected readonly lives = computed(() => {
    const all = (this.data.data()?.part.lives ?? []).filter((l) => (!this.shown() || l.groups.includes(this.shown())) && matchesSearch(l.nameAr, this.query()));
    return this.shown() ? all : all.sort((a, b) => a.nameAr.localeCompare(b.nameAr, 'ar'));
  });

  /** The hadiths the group is known by. */
  protected readonly hadiths = computed(() => (this.data.data()?.hadiths ?? []).filter((h) => h.group === this.shown()).map((h) => h.hadith));

  /** The chapters shown under the names: those that name the people of the group, and the lists of names with every name. */
  protected readonly chapters = computed(() => {
    const all = this.data.data()?.chapters ?? [];
    return this.query() ? [] : this.shown() ? all.filter((c) => NAMED_IN[this.shown()]?.includes(c.number)) : all.filter((c) => c.number !== MOTHERS);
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
