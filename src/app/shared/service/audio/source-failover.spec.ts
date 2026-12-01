import { SourceFailover } from './source-failover';

describe('SourceFailover', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  /**
   * A failover over three sources that records every move.
   *
   * @returns the failover and the moves it made
   */
  function make(): { failover: SourceFailover<string>; moves: string[] } {
    const moves: string[] = [];
    const failover = new SourceFailover<string>((from, to) => moves.push(`${from}>${to}`));
    failover.start(['a', 'b', 'c']);
    return { failover, moves };
  }

  it('tries each source twice (the rule of retryStep), then the next, round and round without limit', () => {
    const { failover, moves } = make();
    for (let i = 0; i < 9; i++) {
      failover.fail();
      vi.advanceTimersByTime(30_000);
    }
    expect(moves.map((m) => m.split('>')[1])).toEqual(['a', 'b', 'b', 'c', 'c', 'a', 'a', 'b', 'b']);
    expect(failover.failures).toBe(9);
  });

  it('waits longer after each failure, never more than 30 seconds', () => {
    const { failover, moves } = make();
    failover.fail();
    vi.advanceTimersByTime(999);
    expect(moves).toEqual([]);
    vi.advanceTimersByTime(1);
    expect(moves).toEqual(['a>a']);
    for (let i = 0; i < 20; i++) {
      failover.fail();
    }
    vi.advanceTimersByTime(29_999);
    expect(moves).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(moves).toHaveLength(2);
  });

  it('forgets the failures once sound plays, and starts the next round from the source that played', () => {
    const { failover, moves } = make();
    for (let i = 0; i < 3; i++) {
      failover.fail();
      vi.advanceTimersByTime(30_000);
    }
    expect(failover.source).toBe('b');
    failover.playing();
    expect(failover.failures).toBe(0);
    failover.fail();
    vi.advanceTimersByTime(30_000);
    expect(moves.at(-1)).toBe('b>b');
  });

  it('retries at once when the network comes back, and a new item cancels the old retry', () => {
    const { failover, moves } = make();
    failover.fail();
    failover.retryNow();
    expect(moves).toEqual(['a>a']);
    failover.fail();
    failover.start(['x']);
    vi.advanceTimersByTime(60_000);
    expect(moves).toEqual(['a>a']);
    expect(failover.source).toBe('x');
  });
});
