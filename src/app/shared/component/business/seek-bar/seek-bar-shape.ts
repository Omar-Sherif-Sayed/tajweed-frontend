/**
 * The geometry of the seek bar (F3), apart from the component so that it is tested without a page: which part of the file
 * the bar shows, one segment per ayah, and the lines of the wave. The wave is only ever the recording's own loudness; until
 * it is known every line has the same height (`tajweed-docs/docs/plan/seek-bar-plan.md`).
 */
import { DtoAyahTiming } from '@shared/schema/response/reciter';
import { Stretch } from '@shared/service/audio/playback-plan';

/** One ayah's stretch — `ayah` is `null` when the recitation has no timings, 0 for what comes before ayah 1. */
export interface Segment extends Stretch {
  /** The ayah. */
  readonly ayah: number | null;
}

/** The loudness of a file. */
export interface Loudness {
  /** How long one value lasts. */
  readonly stepMs: number;
  /** The values, 0 to 255. */
  readonly peaks: Uint8Array;
}

/** One line of the wave. */
interface Line {
  /** Where it stands, in pixels. */
  readonly x: number;
  /** Its loudness. */
  readonly value: number;
}

/** From one line of the wave to the next, in pixels: a line of 2 and a space of 1. */
const PITCH = 3;

/** The narrowest average segment that is still set apart from its neighbours, in pixels. */
const NARROWEST = 8;

/** The height of a line while the loudness is not known, in pixels. */
const PLAIN = 4;

/**
 * The segments of the bar: one per ayah, touching each other from the start of the bar to its end.
 *
 * @param timings the surah's timings, or none
 * @param shown the part of the file the bar shows
 * @returns at least one segment
 */
export function segmentsOf(timings: readonly DtoAyahTiming[], shown: Stretch): Segment[] {
  const inside = timings.filter((t) => t.endMs > shown.startMs && t.startMs < shown.endMs);
  if (inside.length === 0) {
    return [{ ayah: null, ...shown }];
  }
  return inside.map((t, i) => ({
    ayah: t.ayah,
    startMs: i === 0 ? shown.startMs : t.startMs,
    endMs: inside[i + 1]?.startMs ?? shown.endMs,
  }));
}

/**
 * The bytes of the backend's `peaks`.
 *
 * @param base64 the text
 * @returns the values
 */
export function decodePeaks(base64: string): Uint8Array {
  return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

/**
 * The lines of the bar as an SVG path, left to right: grouped by ayah when there is room, one run when there is not
 * (286 ayahs on a phone).
 *
 * @param segments the segments
 * @param loudness the loudness, or `null` for the plain bar
 * @param width the bar's width in pixels
 * @param height its height
 * @returns the path's `d`
 */
export function wavePath(segments: readonly Segment[], loudness: Loudness | null, width: number, height: number): string {
  const shown: Stretch = { startMs: segments[0].startMs, endMs: segments[segments.length - 1].endMs };
  const span = shown.endMs - shown.startMs;
  if (span <= 0 || width <= 0) {
    return '';
  }
  const apart = width / segments.length >= NARROWEST;
  const runs: readonly Stretch[] = apart ? segments : [shown];
  const lines: Line[] = [];
  for (const run of runs) {
    const from = ((run.startMs - shown.startMs) / span) * width + (apart ? 1 : 0);
    const room = ((run.endMs - run.startMs) / span) * width - (apart ? 2 : 0);
    const count = Math.max(1, Math.floor((room + 1) / PITCH));
    const each = (run.endMs - run.startMs) / count;
    for (let i = 0; i < count; i++) {
      const start = run.startMs + i * each;
      lines.push({ x: from + (Math.max(room, 1) * (i + 0.5)) / count, value: loudness ? mean(loudness, start, start + each) : 0 });
    }
  }
  const loudest = Math.max(1, ...lines.map((l) => l.value));
  return lines
    .map(({ x, value }) => {
      // The round ends of a line add its width to its height.
      const h = Math.max(1, (loudness ? (value / loudest) * height : PLAIN) - 2);
      return `M${x.toFixed(1)} ${((height - h) / 2).toFixed(1)}v${h.toFixed(1)}`;
    })
    .join('');
}

/**
 * The average loudness of a moment.
 *
 * @param loudness the loudness
 * @param startMs its start
 * @param endMs its end
 * @returns 0 to 255
 */
function mean({ stepMs, peaks }: Loudness, startMs: number, endMs: number): number {
  const from = Math.min(peaks.length, Math.floor(startMs / stepMs));
  const to = Math.min(peaks.length, Math.max(from + 1, Math.ceil(endMs / stepMs)));
  let sum = 0;
  for (let i = from; i < to; i++) {
    sum += peaks[i];
  }
  return to > from ? sum / (to - from) : 0;
}
