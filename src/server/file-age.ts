/** A file whose name changes with its content: Angular's own (`main-VMGQ5N6W.js`) and the fonts beside them. */
const VERSIONED = /-[A-Z0-9]{8}\.\w+$/;

/** A year and a day, in seconds. */
const YEAR = 365 * 24 * 60 * 60;
const DAY = 24 * 60 * 60;

/**
 * How long a browser may keep a file without asking again: a year for a file whose name changes with its content; a day for
 * the others (the paintings, the figures of the books, the fonts of the mushaf), so that one that was corrected reaches those
 * who saw the first. After the day the browser asks, and is mostly told that nothing changed.
 *
 * @param path the file's path
 * @returns the header `Cache-Control`
 */
export function fileAge(path: string): string {
  return VERSIONED.test(path) ? `public, max-age=${YEAR}, immutable` : `public, max-age=${DAY}`;
}
