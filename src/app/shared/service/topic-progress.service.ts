import { afterNextRender, inject, Injectable, signal } from '@angular/core';
import { LocalStore } from './local-store';

/**
 * The stations of «أبواب العلم» the visitor has opened, kept on the device only (AGENTS.md §2). They are read after the
 * first drawing, so that the page drawn by the server and the browser's first one are the same.
 */
@Injectable({ providedIn: 'root' })
export class TopicProgressService {
  /** The browser's storage. */
  private readonly store = inject(LocalStore);

  /** A subject's code → the places of its stations opened, from 1. */
  readonly opened = signal<Readonly<Record<string, readonly number[]>>>({});

  /** Reads what the device keeps. */
  constructor() {
    afterNextRender(() => this.opened.set(this.store.read('topics', {})));
  }

  /**
   * Remembers that a station was opened.
   *
   * @param code the subject's code
   * @param position the station's place, from 1
   */
  open(code: string, position: number): void {
    const kept = this.store.read<Readonly<Record<string, readonly number[]>>>('topics', {});
    const next = kept[code]?.includes(position) ? kept : { ...kept, [code]: [...(kept[code] ?? []), position] };
    this.opened.set(next);
    this.store.write('topics', next);
  }
}
