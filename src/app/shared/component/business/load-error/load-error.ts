import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonComponent } from '@shared/component/general/button/button';
import { isMissing } from '@shared/utils/missing';

/** What this message needs of a request: whether its answer never came, and how to ask again. Every `injectQuery` has both. */
export interface AskedRequest {
  /** Whether the request failed and there is no earlier answer to show. */
  readonly isLoadingError: () => boolean;
  /** Asks again; it ends when the answer has come or has failed once more. */
  readonly refetch: () => Promise<unknown>;
  /** Why it failed. */
  readonly error?: () => unknown;
}

/**
 * «The server cannot be reached right now», with «try again», for a page that stays useful without the answer (the home, the
 * notes): the page is drawn as it is, and this says why a part of it is missing. Nothing is drawn while all is well, nor while
 * the first answer is on its way. «Try again» asks only for what failed. What the backend answers does not exist (an old address)
 * is «nothing was found», with nothing to try again.
 */
@Component({
  selector: 'tj-load-error',
  imports: [TranslatePipe, ButtonComponent],
  template: `
    @if (failed() || asking()) {
      <div class="my-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-dotsoft p-3 text-sm">
        <p role="status">{{ (asking() ? 'common.loading' : missing() ? 'search.noResults' : message()) | translate }}</p>
        @if (!missing()) {
          <tj-button variant="text" [disabled]="asking()" (pressed)="retry()">{{ 'common.retry' | translate }}</tj-button>
        }
      </div>
    }
  `,
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadErrorComponent {
  /** The requests of the page whose answers it shows. */
  readonly requests = input.required<readonly AskedRequest[]>();

  /** What it says: the server cannot be reached, unless the page has a closer word. */
  readonly message = input('about.unreachable');

  /** Whether the visitor pressed «try again» and the answer has not come yet. */
  protected readonly asking = signal(false);

  /** Whether an answer is missing. */
  protected readonly failed = computed(() => this.requests().some((r) => r.isLoadingError()));

  /** Whether all that failed is what the backend does not have. */
  protected readonly missing = computed(() => {
    const failed = this.requests().filter((r) => r.isLoadingError());
    return failed.length > 0 && failed.every((r) => isMissing(r.error?.()));
  });

  /** Asks again for each answer that is missing. */
  protected async retry(): Promise<void> {
    this.asking.set(true);
    await Promise.allSettled(this.requests().filter((r) => r.isLoadingError()).map((r) => r.refetch()));
    this.asking.set(false);
  }
}
