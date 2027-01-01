/** How long the player may be without sound and without data before it counts as a failure. */
export const STALL_MS = 10_000;

/** The same for a source just asked for: some take long to answer. */
export const OPENING_MS = 20_000;

/** How often it is looked at. */
const LOOK_MS = 1000;

/**
 * Notices a sound that stopped without the browser saying so (the author, 2027-01-01): when the network goes, a live stream
 * only falls silent, and no error ever comes. The player says each time the sound moved or data came; when neither happened
 * for too long, the watch says so, once.
 */
export class StallWatch {
  /** The look at the clock, or `null` when not watching. */
  private timer: ReturnType<typeof setInterval> | null = null;

  /** When the last sign came. */
  private last = 0;

  /**
   * @param stalled told when nothing came for too long
   */
  constructor(private readonly stalled: () => void) {}

  /**
   * Begins to watch, as if a sign had just come.
   *
   * @param limitMs how long nothing may come
   */
  start(limitMs = STALL_MS): void {
    this.stop();
    this.last = Date.now();
    this.timer = setInterval(() => {
      if (this.quietMs() >= limitMs) {
        this.stop();
        this.stalled();
      }
    }, LOOK_MS);
  }

  /** The sound moved, or data came. */
  alive(): void {
    this.last = Date.now();
  }

  /** Watches no more: paused, stopped, or a try is already waiting for its time. */
  stop(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /**
   * How long nothing has come.
   *
   * @returns milliseconds; 0 when not watching
   */
  quietMs(): number {
    return this.timer === null ? 0 : Date.now() - this.last;
  }
}
