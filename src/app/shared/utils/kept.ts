// What the application keeps on the device, value by value: what a good one looks like, how many things it holds, and how the
// one here and the one of a settings file become one (F47, RT-24). Pure functions, tested in kept.spec.ts.
import type { BookPlace } from '@shared/service/book-place.service';
import type { ReadingPosition } from '@shared/service/reading.service';
import { DAY_ITEMS, DayRecord, HifzRange, Khatma } from './study';

/** The rules of one kept value. */
export interface KeptRule<T> {
  /**
   * Reads a value that came from outside the application's own hands: what is good of it stays.
   *
   * @param value the value, of any kind
   * @returns the good value, or `undefined` when nothing of it can be used
   */
  readonly clean: (value: unknown) => T | undefined;
  /**
   * Makes one value of two: nothing of the first is lost, and the second adds what the first has not.
   *
   * @param here the value on this device
   * @param other the other value
   * @returns the two together
   */
  readonly merge: (here: T, other: T) => T;
  /**
   * How many things it holds — for what the visitor made, not for a setting.
   *
   * @param value the value
   * @returns the number
   */
  readonly count?: (value: T) => number;
}

/** A text for each ayah (`surah:ayah`): the notes, the marks. */
export type ByAyah = Readonly<Record<string, string>>;

/** The day's total of the misbaha. */
export interface DayTotal {
  /** The day, `YYYY-MM-DD` in the visitor's time. */
  readonly day: string;
  /** How many times were counted that day. */
  readonly total: number;
}

/** Every list and record the visitor makes, by its key. */
export interface KeptLists {
  /** The notes (F32). */
  readonly notes: ByAyah;
  /** The marks (F25): the colour's id. */
  readonly markers: ByAyah;
  /** The memorised ranges (F30). */
  readonly hifz: readonly HifzRange[];
  /** The prayer and fasting record (F37), by day. */
  readonly tracker: Readonly<Record<string, DayRecord>>;
  /** The khatma (F31). */
  readonly khatma: Khatma | null;
  /** Where the visitor stopped in the Quran. */
  readonly position: ReadingPosition | null;
  /** Where the visitor stopped in each book (F14). */
  readonly books: Readonly<Record<string, BookPlace>>;
  /** The stations opened of each subject (F54). */
  readonly topics: Readonly<Record<string, readonly number[]>>;
  /** The events opened of the Seerah (F55). */
  readonly seerah: readonly string[];
  /** The day's total of the misbaha (F24). */
  readonly misbahaToday: DayTotal | null;
}

/** The key of a list or record the visitor makes. */
export type ListKey = keyof KeptLists;

/** The key of a setting: one small value, of which the last choice is the one that counts. */
export type SettingKey =
  | 'textSize'
  | 'text.tashkeel'
  | 'text.tashkeelBySection'
  | 'text.size'
  | 'place'
  | 'prayerMethod'
  | 'asrSchool'
  | 'hijriAdjust'
  | 'recitation'
  | 'hifz-recitation'
  | 'misbahaTarget'
  | 'showTranslation'
  | 'translationSource';

/** Every key the application keeps on the device. A new one is written here first: the settings file carries only these. */
export type KeptKey = ListKey | SettingKey;

/** A day: `YYYY-MM-DD`. */
const DAY = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** An ayah: `surah:ayah`. */
const AYAH = /^([1-9]|[1-9]\d|10\d|11[0-4]):[1-9]\d{0,2}$/;

/**
 * Whether a value is an object with named values, not a list and not nothing.
 *
 * @param value the value
 * @returns whether it is
 */
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Whether a value is a whole number within limits.
 *
 * @param value the value
 * @param min the least
 * @param max the greatest
 * @returns whether it is
 */
function whole(value: unknown, min: number, max = Number.MAX_SAFE_INTEGER): value is number {
  return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
}

/**
 * The good entries of a record.
 *
 * @param value the value, of any kind
 * @param entry reads one entry; `undefined` leaves it out
 * @typeParam T an entry's type
 * @returns the record, or `undefined` when the value is not one, or when it has entries and none is good
 */
function record<T>(value: unknown, entry: (key: string, value: unknown) => T | undefined): Readonly<Record<string, T>> | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  const entries = Object.entries(value);
  const good = entries.flatMap(([k, v]) => {
    const read = entry(k, v);
    return read === undefined ? [] : [[k, read] as const];
  });
  return entries.length && !good.length ? undefined : Object.fromEntries(good);
}

/**
 * The good items of a list.
 *
 * @param value the value, of any kind
 * @param good whether an item can be used
 * @typeParam T an item's type
 * @returns the list, or `undefined` when the value is not one, or when it has items and none is good
 */
function list<T>(value: unknown, good: (item: unknown) => item is T): readonly T[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const kept = value.filter(good);
  return value.length && !kept.length ? undefined : kept;
}

/**
 * The rule of a record of texts by ayah.
 *
 * @param both makes one text of two that differ
 * @returns the rule
 */
function byAyah(both: (here: string, other: string) => string): KeptRule<ByAyah> {
  return {
    clean: (v) => record(v, (k, text) => (AYAH.test(k) && typeof text === 'string' && text ? text : undefined)),
    merge: (here, other) => ({
      ...other,
      ...Object.fromEntries(Object.entries(here).map(([k, text]) => [k, k in other ? both(text, other[k]) : text])),
    }),
    count: (v) => Object.keys(v).length,
  };
}

/**
 * The rule of a setting: the one on this device stays.
 *
 * @param good whether a value can be used
 * @returns the rule
 */
function setting(good: (value: unknown) => boolean): KeptRule<unknown> {
  return { clean: (v) => (good(v) ? v : undefined), merge: (here) => here };
}

/**
 * A record of texts with one ayah's text changed.
 *
 * @param all the record
 * @param ayah the ayah, `surah:ayah`
 * @param text its text, or nothing to take it out
 * @returns the new record
 */
export function withAyah(all: ByAyah, ayah: string, text: string | null): ByAyah {
  const next = { ...all };
  delete next[ayah];
  return text ? { ...next, [ayah]: text } : next;
}

/**
 * Two texts of one note, both kept: one alone when it holds the other.
 *
 * @param here the first text
 * @param other the second text
 * @returns one text
 */
export function bothTexts(here: string, other: string): string {
  return here.includes(other) ? here : other.includes(here) ? other : `${here}\n\n${other}`;
}

/**
 * Whether two entries are the same memorised range, whatever was reviewed of it since.
 *
 * @param a one
 * @param b the other
 * @returns whether they are
 */
export function sameRange(a: HifzRange, b: HifzRange): boolean {
  return a.surah === b.surah && a.from === b.from && a.to === b.to && a.learned === b.learned;
}

/**
 * Whether a value is a memorised range.
 *
 * @param v the value
 * @returns whether it is
 */
function isRange(v: unknown): v is HifzRange {
  return (
    isRecord(v) && whole(v['surah'], 1, 114) && whole(v['from'], 1, 286) && whole(v['to'], v['from'], 286) && DAY.test(String(v['learned'])) && whole(v['reviews'], 0, 100)
  );
}

/** The rules of every list and record. */
export const KEPT_LISTS: { readonly [K in ListKey]: KeptRule<KeptLists[K]> } = {
  notes: byAyah(bothTexts),
  markers: byAyah((here) => here),
  hifz: {
    clean: (v) => list(v, isRange),
    merge: (here, other) => [
      ...here.map((r) => {
        const same = other.find((o) => sameRange(o, r));
        return same && same.reviews > r.reviews ? { ...r, reviews: same.reviews } : r;
      }),
      ...other.filter((o) => !here.some((r) => sameRange(o, r))),
    ],
    count: (v) => v.length,
  },
  tracker: {
    clean: (v) =>
      record(v, (day, done) =>
        DAY.test(day) && isRecord(done) ? Object.fromEntries(DAY_ITEMS.filter((i) => typeof done[i] === 'boolean').map((i) => [i, done[i] as boolean])) : undefined,
      ),
    merge: (here, other) => {
      const days = { ...other, ...here };
      for (const day of Object.keys(here).filter((d) => d in other)) {
        days[day] = { ...other[day], ...here[day], ...Object.fromEntries(DAY_ITEMS.filter((i) => here[day][i] || other[day][i]).map((i) => [i, true])) };
      }
      return days;
    },
    count: (v) => Object.values(v).filter((day) => Object.values(day).some(Boolean)).length,
  },
  khatma: {
    clean: (v) => {
      if (v === null) {
        return null;
      }
      return isRecord(v) && whole(v['days'], 1, 365) && DAY.test(String(v['started'])) && whole(v['readThrough'], 0, 604)
        ? { days: v['days'], started: String(v['started']), readThrough: v['readThrough'] }
        : undefined;
    },
    merge: (here, other) =>
      here && other && here.days === other.days && here.started === other.started
        ? { ...here, readThrough: Math.max(here.readThrough, other.readThrough) }
        : (here ?? other),
    count: (v) => (v ? 1 : 0),
  },
  position: {
    clean: (v) => {
      if (v === null) {
        return null;
      }
      if (!isRecord(v) || !whole(v['surah'], 1, 114) || !whole(v['ayah'], 1, 286)) {
        return undefined;
      }
      const at = { surah: v['surah'], ayah: v['ayah'] };
      return whole(v['page'], 1, 604) ? { ...at, page: v['page'] } : at;
    },
    merge: (here, other) => here ?? other,
  },
  books: {
    clean: (v) =>
      record(v, (_, place) =>
        isRecord(place) &&
        (typeof place['chapter'] === 'string' || whole(place['chapter'], 0)) &&
        typeof place['title'] === 'string' &&
        (place['item'] === null || whole(place['item'], 0)) &&
        Number.isFinite(place['at'])
          ? (place as unknown as BookPlace)
          : undefined,
      ),
    merge: (here, other) => ({ ...other, ...Object.fromEntries(Object.entries(here).map(([b, p]) => [b, b in other && other[b].at > p.at ? other[b] : p])) }),
    count: (v) => Object.keys(v).length,
  },
  topics: {
    clean: (v) => record(v, (_, stations) => list(stations, (s): s is number => whole(s, 1))),
    merge: (here, other) => ({ ...other, ...Object.fromEntries(Object.entries(here).map(([t, s]) => [t, [...new Set([...s, ...(other[t] ?? [])])]])) }),
    count: (v) => Object.values(v).reduce((n, stations) => n + stations.length, 0),
  },
  seerah: {
    clean: (v) => list(v, (code): code is string => typeof code === 'string' && !!code),
    merge: (here, other) => [...new Set([...here, ...other])],
    count: (v) => v.length,
  },
  misbahaToday: {
    clean: (v) => (v === null ? null : isRecord(v) && DAY.test(String(v['day'])) && whole(v['total'], 0) ? { day: String(v['day']), total: v['total'] } : undefined),
    merge: (here, other) => {
      if (!here || !other || here.day !== other.day) {
        return (here?.day ?? '') >= (other?.day ?? '') ? here : other;
      }
      return here.total >= other.total ? here : other;
    },
  },
};

/** The rules of every setting. */
const KEPT_SETTINGS: Readonly<Record<SettingKey, KeptRule<unknown>>> = {
  textSize: setting((v) => whole(v, 0, 4)),
  'text.tashkeel': setting((v) => typeof v === 'boolean'),
  'text.tashkeelBySection': setting((v) => isRecord(v) && Object.values(v).every((on) => typeof on === 'boolean')),
  'text.size': setting((v) => whole(v, -2, 4)),
  place: setting((v) => v === null || (isRecord(v) && Math.abs(Number(v['lat'] ?? NaN)) <= 90 && Math.abs(Number(v['lng'] ?? NaN)) <= 180)),
  prayerMethod: setting((v) => v === null || typeof v === 'string'),
  asrSchool: setting((v) => v === 'standard' || v === 'hanafi'),
  hijriAdjust: setting((v) => whole(v, -2, 2)),
  recitation: setting((v) => whole(v, 1)),
  'hifz-recitation': setting((v) => v === null || whole(v, 1)),
  misbahaTarget: setting((v) => v === 0 || v === 33 || v === 100),
  showTranslation: setting((v) => typeof v === 'boolean'),
  translationSource: setting((v) => v === null || typeof v === 'string'),
};

/** The rules of every kept value, by its key. */
export const KEPT = { ...KEPT_SETTINGS, ...KEPT_LISTS } as unknown as Readonly<Record<KeptKey, KeptRule<unknown>>>;

/** Every key. */
export const KEPT_KEYS = Object.keys(KEPT) as readonly KeptKey[];

/**
 * Whether a name is a key of ours.
 *
 * @param key the name
 * @returns whether it is
 */
export function isKeptKey(key: string): key is KeptKey {
  return Object.hasOwn(KEPT, key);
}
