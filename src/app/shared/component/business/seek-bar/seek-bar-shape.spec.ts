import { decodePeaks, segmentsOf, wavePath } from './seek-bar-shape';

/** Three ayahs with what comes before them; a silence stands between the second and the third. */
const TIMINGS = [
  { ayah: 0, startMs: 0, endMs: 1000 },
  { ayah: 1, startMs: 1000, endMs: 4000 },
  { ayah: 2, startMs: 4000, endMs: 5500 },
  { ayah: 3, startMs: 6000, endMs: 9900 },
];

/**
 * The lines of a path.
 *
 * @param d the path
 * @returns their place and height
 */
const lines = (d: string): { x: number; h: number }[] =>
  [...d.matchAll(/M([\d.]+) [\d.]+v([\d.]+)/g)].map((m) => ({ x: Number(m[1]), h: Number(m[2]) }));

describe('the seek bar', () => {
  it('gives each ayah its own time and leaves no hole between them', () => {
    expect(segmentsOf(TIMINGS, { startMs: 0, endMs: 10_000 })).toEqual([
      { ayah: 0, startMs: 0, endMs: 1000 },
      { ayah: 1, startMs: 1000, endMs: 4000 },
      { ayah: 2, startMs: 4000, endMs: 6000 },
      { ayah: 3, startMs: 6000, endMs: 10_000 },
    ]);
  });

  it('shows only the chosen range, and one stretch where there are no timings', () => {
    expect(segmentsOf(TIMINGS, { startMs: 4000, endMs: 9900 }).map((s) => s.ayah)).toEqual([2, 3]);
    expect(segmentsOf([], { startMs: 0, endMs: 10_000 })).toEqual([{ ayah: null, startMs: 0, endMs: 10_000 }]);
  });

  it('is plain until the loudness is known, then follows the recording', () => {
    const one = segmentsOf([], { startMs: 0, endMs: 2000 });
    expect(new Set(lines(wavePath(one, null, 300, 36)).map((l) => l.h))).toEqual(new Set([2]));
    const loud = lines(wavePath(one, { stepMs: 100, peaks: decodePeaks(btoa('\x20'.repeat(10) + '\xc8'.repeat(10))) }, 300, 36));
    expect(loud).toHaveLength(99);
    expect(loud[10].h).toBeLessThan(6);
    expect(loud[90].h).toBe(34);
  });

  it('sets the ayahs apart when there is room, and runs on when there is not', () => {
    const all = segmentsOf(TIMINGS, { startMs: 0, endMs: 10_000 });
    const wide = lines(wavePath(all, null, 600, 36)).map((l) => l.x);
    expect(wide.some((x) => x > 59 && x < 61)).toBe(false);
    expect(wide.every((x, i) => i === 0 || x > wide[i - 1])).toBe(true);
    expect(lines(wavePath(all, null, 20, 36))).toHaveLength(7);
    expect(wavePath(all, null, 0, 36)).toBe('');
  });
});
