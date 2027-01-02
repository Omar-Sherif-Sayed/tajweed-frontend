import { computed, inject, Injectable } from '@angular/core';
import { LocalStore } from './local-store';

/**
 * The events of the Seerah the visitor has opened, kept on the device only (AGENTS.md §2). They are read after the first drawing, so that
 * the page drawn by the server and the browser's first one are the same.
 */
@Injectable({ providedIn: 'root' })
export class LifeProgressService {
  /** The browser's storage. */
  private readonly store = inject(LocalStore);

  /** The codes, as the device keeps them. */
  private readonly kept = this.store.list('seerah', [], true);

  /** The codes of the events opened. */
  readonly opened = computed<ReadonlySet<string>>(() => new Set(this.kept.value()));

  /**
   * Remembers that an event was opened.
   *
   * @param code its code
   */
  open(code: string): void {
    this.kept.update((now) => [...new Set([...now, code])]);
  }
}
