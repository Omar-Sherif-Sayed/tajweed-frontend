import { CanMatchFn } from '@angular/router';

/**
 * Matches an address whose last part is a whole number between two others, written as a number is (`2`, not `02` or `2.0`):
 * `/quran/999` is not a surah, so it is a page that does not exist, and the server says so (404).
 *
 * @param from the first number
 * @param to the last number
 * @returns the condition of a route
 */
export function numberMatch(from: number, to: number): CanMatchFn {
  return (route, segments) => {
    const text = segments[(route.path ?? '').split('/').length - 1]?.path ?? '';
    return /^[1-9]\d*$/.test(text) && Number(text) >= from && Number(text) <= to;
  };
}
