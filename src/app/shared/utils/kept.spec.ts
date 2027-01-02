import { TEXT_SIZES } from '@shared/service/reading.service';
import { bothTexts, KEPT, KEPT_KEYS, KEPT_LISTS } from './kept';

/** What is kept on the device, value by value (RT-24). Every text here is made up. */
describe('the kept values', () => {
  const range = { surah: 2, from: 1, to: 5, learned: '2027-01-01', reviews: 1 };
  const day = '2027-01-01';

  it('leave out what is not good, and keep the rest beside it', () => {
    expect(KEPT_LISTS.notes.clean({ '2:255': 'TEST', 'x:1': 'TEST', '115:1': 'TEST', '1:1': 7, '1:2': '' })).toEqual({ '2:255': 'TEST' });
    expect(KEPT_LISTS.hifz.clean([range, null, { ...range, to: 0 }, { ...range, surah: 115 }, 'x'])).toEqual([range]);
    expect(KEPT_LISTS.tracker.clean({ [day]: { fajr: true, other: true }, 'not a day': { fajr: true } })).toEqual({ [day]: { fajr: true } });
    expect(KEPT_LISTS.topics.clean({ a: [1, 0, 'x', 2] })).toEqual({ a: [1, 2] });
  });

  it('are not read at all when they are of another kind, and nothing at all is a good value of a list', () => {
    for (const key of KEPT_KEYS) {
      expect(KEPT[key].clean(undefined), key).toBeUndefined();
      expect(KEPT[key].clean({ wrong: { wrong: Symbol.iterator } }), key).toBeUndefined();
    }
    for (const value of [null, [], 'x', 3, { a: 1 }]) {
      expect(KEPT_LISTS.notes.clean(value)).toBeUndefined();
    }
    expect(KEPT_LISTS.notes.clean({})).toEqual({});
    expect(KEPT_LISTS.hifz.clean([])).toEqual([]);
    expect(KEPT_LISTS.khatma.clean(null)).toBeNull();
    expect(KEPT_LISTS.khatma.clean({ days: 0, started: day, readThrough: 1 })).toBeUndefined();
    expect(KEPT.textSize.clean(TEXT_SIZES.length - 1)).toBe(TEXT_SIZES.length - 1);
    expect(KEPT.textSize.clean(TEXT_SIZES.length)).toBeUndefined();
    expect(KEPT.place.clean({ lat: 30, lng: 31 })).toEqual({ lat: 30, lng: 31 });
    expect(KEPT.place.clean({ lat: 300, lng: 31 })).toBeUndefined();
  });

  it('join without losing anything of the first, and the second time adds nothing', () => {
    const twice = <K extends keyof typeof KEPT_LISTS>(key: K, here: unknown, other: unknown, both: unknown): void => {
      const merge = KEPT[key].merge;
      expect(merge(here, other), key).toEqual(both);
      expect(merge(merge(here, other), other), key).toEqual(both);
      expect(merge(here, here), key).toEqual(here);
    };
    twice('notes', { '1:1': 'A', '1:2': 'B' }, { '1:1': 'C', '1:3': 'D' }, { '1:1': 'A\n\nC', '1:2': 'B', '1:3': 'D' });
    twice('markers', { '1:1': 'review' }, { '1:1': 'reflect', '1:2': 'memorise' }, { '1:1': 'review', '1:2': 'memorise' });
    twice('hifz', [range, range], [{ ...range, reviews: 3 }, { ...range, surah: 3 }], [{ ...range, reviews: 3 }, { ...range, reviews: 3 }, { ...range, surah: 3 }]);
    twice('tracker', { [day]: { fajr: true, asr: false } }, { [day]: { fajr: false, asr: true }, '2027-01-02': { fast: true } }, { [day]: { fajr: true, asr: true }, '2027-01-02': { fast: true } });
    twice('khatma', { days: 30, started: day, readThrough: 40 }, { days: 7, started: day, readThrough: 90 }, { days: 30, started: day, readThrough: 40 });
    twice('khatma', { days: 30, started: day, readThrough: 40 }, { days: 30, started: day, readThrough: 90 }, { days: 30, started: day, readThrough: 90 });
    twice('khatma', null, { days: 7, started: day, readThrough: 9 }, { days: 7, started: day, readThrough: 9 });
    const at = (n: number, chapter: number): object => ({ chapter, title: 'TEST', item: null, at: n });
    twice('books', { a: at(5, 1), b: at(1, 1) }, { a: at(2, 9), b: at(3, 9), c: at(1, 1) }, { a: at(5, 1), b: at(3, 9), c: at(1, 1) });
    twice('topics', { a: [1, 2] }, { a: [2, 3], b: [1] }, { a: [1, 2, 3], b: [1] });
    twice('seerah', ['x'], ['y', 'x'], ['x', 'y']);
    twice('misbahaToday', { day, total: 33 }, { day, total: 5 }, { day, total: 33 });
    twice('misbahaToday', { day, total: 33 }, { day: '2027-01-02', total: 5 }, { day: '2027-01-02', total: 5 });
  });

  it('a note holds both texts, or the one that holds the other', () => {
    expect(bothTexts('A', 'B')).toBe('A\n\nB');
    expect(bothTexts('A B', 'B')).toBe('A B');
    expect(bothTexts('B', 'A B')).toBe('A B');
  });
});
