import { retryStep } from './playback-plan';

/**
 * The resilient part of playback (F11, AGENTS.md §8.3, client guide §5), apart from the audio element so that it can be
 * tested on its own (the review of 2026-12-01): the sources of the item playing, in order; on each failure a retry after
 * a growing delay (capped at 30 s) — the same source first, then the next, round and round, **without limit**; a retry
 * at once when the network comes back; the count of failures reset when sound plays. It decides *when* and *where*; the
 * player loads the source it is told to.
 *
 * @typeParam S - a source of the item
 */
export class SourceFailover<S> {
  /** The item's sources, in the order to try. */
  private list: readonly S[] = [];

  /** The source being tried. */
  private index = 0;

  /** The source the rounds of retries start from: the last one that played. */
  private first = 0;

  /** Failures in a row; 0 after sound played. */
  private count = 0;

  /** The pending retry. */
  private timer: ReturnType<typeof setTimeout> | null = null;

  /** Raised on every new item, so that a retry of an older one never fires. */
  private token = 0;

  /**
   * @param moveTo - told to play another source (or the same one again): the source left and the source to play
   */
  constructor(private readonly moveTo: (from: S | undefined, to: S) => void) {}

  /** The item's sources. */
  get sources(): readonly S[] {
    return this.list;
  }

  /** The source being tried, or `undefined` before an item. */
  get source(): S | undefined {
    return this.list[this.index];
  }

  /** Failures in a row. */
  get failures(): number {
    return this.count;
  }

  /**
   * Begins a new item: its sources, the first one tried first, no failures, no pending retry.
   *
   * @param sources - the sources, in order
   */
  start(sources: readonly S[]): void {
    this.token++;
    this.clear();
    this.list = sources;
    this.index = 0;
    this.first = 0;
    this.count = 0;
  }

  /** Sound is playing: the failures are over, and later rounds start from this source. */
  playing(): void {
    this.count = 0;
    this.first = this.index;
  }

  /** A failure: schedules the next try — the delay and the source from the rule of {@link retryStep}. */
  fail(): void {
    this.count++;
    this.clear();
    const step = retryStep(this.count, this.list.length, this.first);
    const token = this.token;
    this.timer = setTimeout(() => {
      this.timer = null;
      if (token === this.token) {
        this.move(step.sourceIndex);
      }
    }, step.delayMs);
  }

  /** The network is back: tries the current source at once. */
  retryNow(): void {
    this.clear();
    this.move(this.index);
  }

  /** Cancels the pending retry (pause, stop). */
  clear(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  /**
   * Plays another source.
   *
   * @param index - the source
   */
  private move(index: number): void {
    const from = this.list[this.index];
    this.index = index;
    const to = this.list[index];
    if (to !== undefined) {
      this.moveTo(from, to);
    }
  }
}
