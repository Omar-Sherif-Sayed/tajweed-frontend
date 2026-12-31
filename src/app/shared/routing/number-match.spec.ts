import { Route, UrlSegment } from '@angular/router';
import { numberMatch } from './number-match';

describe('numberMatch', () => {
  const matches = (path: string, ...parts: string[]): unknown =>
    numberMatch(1, 114)({ path } as Route, parts.map((p) => new UrlSegment(p, {})), undefined!);

  it('accepts the surahs only', () => {
    expect(matches('quran/:surah', 'quran', '1')).toBe(true);
    expect(matches('quran/:surah', 'quran', '114')).toBe(true);
    for (const wrong of ['0', '115', '999', '-1', '2.5', '02', 'abc', '']) {
      expect(matches('quran/:surah', 'quran', wrong)).toBe(false);
    }
  });

  it('reads the last part of a longer address', () => {
    expect(matches('quran/page/:page', 'quran', 'page', '50')).toBe(true);
    expect(matches('quran/page/:page', 'quran', 'page')).toBe(false);
  });
});
