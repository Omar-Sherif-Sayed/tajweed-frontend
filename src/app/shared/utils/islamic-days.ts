import { addDays, HijriDay, hijriDay } from '@shared/service/hijri.service';

/** The blessed days of F35, in the order the screen lists them. */
export type BlessedDayKind =
  | 'ramadan'
  | 'lastTen'
  | 'eidFitr'
  | 'dhulHijjahTen'
  | 'arafah'
  | 'eidAdha'
  | 'ashura'
  | 'whiteDays'
  | 'mondayThursday'
  | 'friday';

/** A day of the Hijri year: its month (1 – 12, or 0 for every month) and its day. */
export interface HijriMonthDay {
  /** The month, or 0 for every month. */
  readonly month: number;
  /** The day of the month. */
  readonly day: number;
}

/** A blessed day and the HadeethEnc categories whose hadiths speak of it. */
export interface BlessedDayRule {
  /** The day. */
  readonly kind: BlessedDayKind;
  /** The Hijri month and day it falls on (`null` for the weekly days). */
  readonly hijri: HijriMonthDay | null;
  /** The weekdays it falls on (0 = Sunday), for the weekly days. */
  readonly weekdays: readonly number[] | null;
  /**
   * HadeethEnc's own categories for it — the hadiths are HadeethEnc's selection under each, never ours
   * (ids read on hadeethenc.com/api/v1/categories/list on 2026-11-29).
   */
  readonly categoryIds: readonly number[];
}

/**
 * The days and their categories. The dates are the Umm al-Qura calendar's (F27), with the visitor's adjustment.
 * HadeethEnc: 726 «رمضان», 513 «فضل الصيام», 526 «العشر الأواخر من رمضان», 486 «صلاة العيدين», 721 «أحكام وآداب العيد»,
 * 533 «العشر من ذي الحجة», 524 «صيام التطوع», 477 «فضل يوم الجمعة».
 */
export const BLESSED_DAYS: readonly BlessedDayRule[] = [
  { kind: 'ramadan', hijri: { month: 9, day: 1 }, weekdays: null, categoryIds: [726, 513] },
  { kind: 'lastTen', hijri: { month: 9, day: 21 }, weekdays: null, categoryIds: [526] },
  { kind: 'eidFitr', hijri: { month: 10, day: 1 }, weekdays: null, categoryIds: [486, 721] },
  { kind: 'dhulHijjahTen', hijri: { month: 12, day: 1 }, weekdays: null, categoryIds: [533] },
  { kind: 'arafah', hijri: { month: 12, day: 9 }, weekdays: null, categoryIds: [533, 524] },
  { kind: 'eidAdha', hijri: { month: 12, day: 10 }, weekdays: null, categoryIds: [486, 721] },
  { kind: 'ashura', hijri: { month: 1, day: 10 }, weekdays: null, categoryIds: [524] },
  { kind: 'whiteDays', hijri: { month: 0, day: 13 }, weekdays: null, categoryIds: [524] },
  { kind: 'mondayThursday', hijri: null, weekdays: [1, 4], categoryIds: [524] },
  { kind: 'friday', hijri: null, weekdays: [5], categoryIds: [477] },
];

/** A blessed day's next date. */
export interface NextBlessedDay {
  /** The day's rule. */
  readonly rule: BlessedDayRule;
  /** The Gregorian date it falls on, the visitor's day. */
  readonly date: Date;
  /** The same day in the (adjusted) Hijri calendar. */
  readonly hijri: HijriDay;
  /** Days from today (0 = today). */
  readonly inDays: number;
}

/** How far ahead the dates are looked for: a Hijri year and a little more. */
const HORIZON_DAYS = 400;

/**
 * The next date of every blessed day, from today on. The white days are the 13th of the month (the 13th, 14th and
 * 15th — month `0` in the rule means every month).
 *
 * @param today      the visitor's today
 * @param adjustment the visitor's Hijri adjustment in days (−2 … +2)
 * @returns every day with its next date, in the order of {@link BLESSED_DAYS}
 */
export function nextBlessedDays(today: Date, adjustment: number): NextBlessedDay[] {
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 12);
  const found = new Map<BlessedDayKind, NextBlessedDay>();
  for (let i = 0; i < HORIZON_DAYS && found.size < BLESSED_DAYS.length; i++) {
    const date = addDays(start, i);
    const h = hijriDay(addDays(date, adjustment));
    for (const rule of BLESSED_DAYS) {
      if (found.has(rule.kind)) {
        continue;
      }
      const hit = rule.weekdays
        ? rule.weekdays.includes(date.getDay())
        : rule.hijri !== null && h.day === rule.hijri.day && (rule.hijri.month === 0 || h.month === rule.hijri.month);
      if (hit) {
        found.set(rule.kind, { rule, date, hijri: h, inDays: i });
      }
    }
  }
  return BLESSED_DAYS.map((r) => found.get(r.kind)).filter((d): d is NextBlessedDay => d !== undefined);
}
