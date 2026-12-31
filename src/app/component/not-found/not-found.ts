import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { describePage } from '@shared/service/page-head.service';
import { SettingsService } from '@shared/service/settings.service';

/** A page that does not exist: answered with status 404 by the server, with a link home. */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-not-found',
  imports: [TranslatePipe, RouterLink],
  template: `
    <h1 class="design-title">{{ 'notFound.title' | translate }}</h1>
    <a [routerLink]="['/', settings.preferences().lang]" class="design-chip mt-3">{{ 'nav.home' | translate }}</a>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundComponent {
  /** The visitor's language, for the link home. */
  protected readonly settings = inject(SettingsService);

  /** Names the page, and sets the server's answer to 404. */
  constructor() {
    describePage({ missing: true });
  }
}
