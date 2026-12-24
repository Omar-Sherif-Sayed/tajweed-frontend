import { afterNextRender, DestroyRef, inject, Injectable, signal } from '@angular/core';

/** One browser clock for the date, local time and next prayer. The server never supplies a time zone. */
@Injectable({ providedIn: 'root' })
export class MinuteClock {
  /** Remains empty through hydration. */
  readonly now = signal<Date | null>(null);

  /** Align updates with minute boundaries, including after a sleeping tab wakes up. */
  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      let timer: ReturnType<typeof setTimeout>;
      /** Schedule from the real clock each time to avoid accumulating drift. */
      const tick = (): void => {
        const now = new Date();
        this.now.set(now);
        timer = setTimeout(tick, 60_000 - now.getTime() % 60_000);
      };
      tick();
      destroy.onDestroy(() => clearTimeout(timer));
    });
  }
}
