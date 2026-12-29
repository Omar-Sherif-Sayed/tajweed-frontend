import { afterNextRender, inject, Injectable, signal } from '@angular/core';
import { LocalStore } from './local-store';

/**
 * The events of the Seerah the visitor has opened, kept on the device only (AGENTS.md §2). They are read after the first drawing, so that
 * the page drawn by the server and the browser's first one are the same.
 */
@Injectable({ providedIn: 'root' })
export class LifeProgressService {
  /** The browser's storage. */
  private readonly store = inject(LocalStore);

  /** The codes of the events opened. */
  readonly opened = signal<ReadonlySet<string>>(new Set());

  /** Reads what the device keeps. */
  constructor() {
    afterNextRender(() => this.opened.set(new Set(this.store.read<readonly string[]>('seerah', []))));
  }

  /**
   * Remembers that an event was opened.
   *
   * @param code its code
   */
  open(code: string): void {
    const next = new Set([...this.store.read<readonly string[]>('seerah', []), code]);
    this.opened.set(next);
    this.store.write('seerah', [...next]);
  }
}
