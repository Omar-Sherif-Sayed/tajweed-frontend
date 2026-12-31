import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { startWith } from 'rxjs';
import { ListSearchComponent } from '@shared/component/general/list-search/list-search';
import { SECTION_GROUPS, Section, sectionLink } from '@shared/constants/sections';
import { SettingsService } from '@shared/service/settings.service';
import { matchesSearch } from '@shared/utils/search-key';

/**
 * «كل الأقسام» (design 7): every section of the product F1 – F55 by group, each with where it stands on the web — its
 * page, the page that holds it, why it is not ready yet, or that it belongs to the phones.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-sections',
  imports: [TranslatePipe, RouterLink, NgTemplateOutlet, ListSearchComponent],
  templateUrl: './sections.html',
  styleUrl: './sections.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectionsComponent {
  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface texts. */
  private readonly translate = inject(TranslateService);

  /** Fires when the texts of another language are shown. */
  private readonly shownLanguage = toSignal(this.translate.onLangChange.pipe(startWith(null)));

  /** What is typed in the search box. */
  protected readonly query = signal('');

  /** The groups with the sections whose name answers the search. */
  protected readonly groups = computed(() => {
    this.shownLanguage();
    return SECTION_GROUPS.map((g) => ({ ...g, sections: g.sections.filter((s) => matchesSearch(this.translate.instant('feature.' + s.id), this.query())) })).filter((g) => g.sections.length > 0);
  });

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /**
   * The link of a section.
   *
   * @param s - the section
   * @returns the router commands, or `null` for a phone feature
   */
  protected link(s: Section): string[] | null {
    return sectionLink(this.lang(), s);
  }
}
