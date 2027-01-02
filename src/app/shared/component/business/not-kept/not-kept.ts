import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonComponent } from '@shared/component/general/button/button';
import { LocalStore } from '@shared/service/local-store';

/**
 * Says, on any page, that the browser refused to keep what the visitor has just done (its room is full, or it keeps nothing of
 * any site): it lives until the page is closed. Said once a visit, above the player bar, and the visitor can put it away.
 */
@Component({
  selector: 'tj-not-kept',
  imports: [TranslatePipe, ButtonComponent],
  template: `
    @if (shown()) {
      <div class="fixed inset-x-4 z-40 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3 text-sm text-ink shadow-lg" style="bottom: calc(var(--bar-space, 0px) + .75rem)">
        <p role="alert" class="min-w-0 flex-1">{{ 'common.notKept' | translate }}</p>
        <tj-button variant="text" (pressed)="read.set(true)">{{ 'common.close' | translate }}</tj-button>
      </div>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotKeptComponent {
  /** The browser's storage. */
  private readonly store = inject(LocalStore);

  /** Whether the visitor has put it away. */
  protected readonly read = signal(false);

  /** Whether it is shown. */
  protected readonly shown = computed(() => this.store.refused() && !this.read());
}
