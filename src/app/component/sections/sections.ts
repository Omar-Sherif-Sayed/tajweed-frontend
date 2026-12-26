import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { SECTION_GROUPS, Section, sectionLink } from '@shared/constants/sections';
import { SettingsService } from '@shared/service/settings.service';

/**
 * «كل الأقسام» (design 7): every section of the product F1 – F53 by group, each with where it stands on the web — its
 * page, the page that holds it, why it is not ready yet, or that it belongs to the phones.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-sections',
  imports: [TranslatePipe, RouterLink, NgTemplateOutlet],
  templateUrl: './sections.html',
  styleUrl: './sections.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectionsComponent {
  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The groups. */
  protected readonly groups = SECTION_GROUPS;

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
