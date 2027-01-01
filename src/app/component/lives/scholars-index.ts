import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { ChoiceComponent } from '@shared/component/general/choice/choice';
import { ListSearchComponent } from '@shared/component/general/list-search/list-search';
import { LifeService } from '@shared/service/integration/life/life.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';
import { injectGroupNames } from './life-texts';

/** The scholars of Islam (F51) on a line by the years they died in, with their groups; a full dot is a scholar one of whose books is read here. */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-scholars-index',
  imports: [LoadErrorComponent, RouterLink, TranslatePipe, ChoiceComponent, ListSearchComponent],
  templateUrl: './scholars-index.html',
  styleUrl: './scholars-index.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScholarsIndexComponent {
  /** The Lives. */
  private readonly service = inject(LifeService);

  /** The part. */
  protected readonly data = injectQuery(() => ({
    queryKey: ['lives', 'scholars'],
    queryFn: () => this.service.getPart('scholars'),
    staleTime: 60 * 60 * 1000,
  }));

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The groups' names. */
  protected readonly names = injectGroupNames();

  /** The group shown, or an empty text for every scholar. */
  protected readonly shown = signal('');

  /** What is typed in the search box. */
  protected readonly query = signal('');

  /** The scholars of the group whose name answers the search. */
  protected readonly lives = computed(() => (this.data.data()?.part.lives ?? []).filter((l) => (!this.shown() || l.groups.includes(this.shown())) && matchesSearch(l.nameAr, this.query())));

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
