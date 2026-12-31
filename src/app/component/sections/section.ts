import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { findSection } from '@shared/constants/sections';
import { describePage } from '@shared/service/page-head.service';
import { SettingsService } from '@shared/service/settings.service';

/**
 * The page of a section that is not ready yet (design 3's tiles open it): its name, that it is not ready, why — the
 * permission, reviewer, edition, key or recordings it waits for — and that nothing is shown before it is verified. No
 * content is made up to fill it.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-section',
  imports: [TranslatePipe, RouterLink],
  template: `
    @if (section(); as s) {
      <h1 class="design-title">{{ 'feature.' + s.id | translate }}</h1>
      <div class="border-t border-border pt-5">
        <p class="text-lg font-semibold text-ink">{{ 'sections.notReady' | translate }}</p>
        @if (s.reason) {
          <p class="mt-1 text-muted">{{ 'sections.reason.' + s.reason | translate }}</p>
        }
        <p class="mt-3 text-sm text-muted">{{ 'sections.noUse' | translate }}</p>
      </div>
    } @else {
      <h1 class="design-title">{{ 'sections.title' | translate }}</h1>
    }
    <a [routerLink]="['/', lang(), 'sections']" class="design-chip mt-6">
      {{ 'sections.title' | translate }}
    </a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SectionComponent {
  /** The feature number from the route, e.g. `f12`. */
  readonly id = input.required<string>();

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The section, when the number is known. */
  protected readonly section = computed(() => findSection(this.id()));

  /** Gives the page its title and its answer to an address that does not exist. */
  constructor() {
    const translate = inject(TranslateService);
    describePage({ name: () => (this.section() ? translate.instant(`feature.${this.section()!.id}`) : null) });
  }
}
