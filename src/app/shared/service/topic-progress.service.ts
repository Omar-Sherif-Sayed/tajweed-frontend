import { inject, Injectable, Signal } from '@angular/core';
import { LocalStore } from './local-store';

/**
 * The stations of «أبواب العلم» the visitor has opened, kept on the device only (AGENTS.md §2). They are read after the
 * first drawing, so that the page drawn by the server and the browser's first one are the same.
 */
@Injectable({ providedIn: 'root' })
export class TopicProgressService {
  /** The browser's storage. */
  private readonly store = inject(LocalStore);

  /** The stations, as the device keeps them. */
  private readonly kept = this.store.list('topics', {}, true);

  /** A subject's code → the places of its stations opened, from 1. */
  readonly opened: Signal<Readonly<Record<string, readonly number[]>>> = this.kept.value;

  /**
   * Remembers that a station was opened.
   *
   * @param code the subject's code
   * @param position the station's place, from 1
   */
  open(code: string, position: number): void {
    this.kept.update((now) => (now[code]?.includes(position) ? now : { ...now, [code]: [...(now[code] ?? []), position] }));
  }
}
