// Writes src/app/shared/constants/date-names.ts: the month and day names of the interface languages Chrome has no names
// for, copied from Node's own data (Unicode CLDR). Never edited by hand. Run: node tools/date-names.mjs
import { writeFileSync } from 'node:fs';

const LANGS = ['ha', 'ps', 'uz'];
const DAY = 24 * 60 * 60 * 1000;

/** The twelve month names of a calendar, found by walking through two years of days. */
function months(lang, calendar, width) {
  const name = new Intl.DateTimeFormat(`${lang}-u-ca-${calendar}`, { month: width, day: 'numeric', timeZone: 'UTC' });
  const number = new Intl.DateTimeFormat(`en-u-ca-${calendar}-nu-latn`, { month: 'numeric', day: 'numeric', timeZone: 'UTC' });
  const part = (format, date) => format.formatToParts(date).find((p) => p.type === 'month').value;
  const names = [];
  for (let t = Date.UTC(2026, 0, 1); t < Date.UTC(2028, 0, 1); t += DAY) {
    names[Number(part(number, t)) - 1] = part(name, t);
  }
  return names;
}

/** The seven weekday names, Sunday first (2026-11-22 was a Sunday). */
function weekdays(lang, width) {
  const format = new Intl.DateTimeFormat(lang, { weekday: width, timeZone: 'UTC' });
  return Array.from({ length: 7 }, (_, i) => format.format(Date.UTC(2026, 10, 22) + i * DAY));
}

const data = {};
for (const lang of LANGS) {
  if (!Intl.DateTimeFormat.supportedLocalesOf(lang).length) {
    throw new Error(`Node has no data for ${lang}: use a build with full ICU`);
  }
  const calendar = new Intl.DateTimeFormat(lang).resolvedOptions().calendar;
  data[lang] = {
    calendar,
    months: months(lang, calendar, 'long'),
    monthsShort: months(lang, calendar, 'short'),
    // CLDR 48 writes two of the Pashto ones wrongly («جماعه II»): Pashto takes the Arabic names, which it uses.
    hijriMonths: months(lang === 'ps' ? 'ar' : lang, 'islamic-umalqura', 'long'),
    weekdays: weekdays(lang, 'long'),
    weekdaysShort: weekdays(lang, 'short'),
  };
}
const text = Object.entries(data)
  .map(([lang, d]) => `  ${lang}: {\n${Object.entries(d).map(([k, v]) => `    ${k}: ${Array.isArray(v) ? `[${v.map((x) => JSON.stringify(x)).join(', ')}]` : `'${v}'`},`).join('\n')}\n  },`)
  .join('\n');
writeFileSync(
  new URL('../src/app/shared/constants/date-names.ts', import.meta.url),
  `// Written by tools/date-names.mjs from Unicode CLDR ${process.versions.cldr}. Do not edit by hand.

/** The names a language's dates are written with. */
export interface DateNames {
  /** The calendar of its civil dates, as CLDR states it (Pashto: the solar Hijri one, like Persian). */
  readonly calendar: 'gregory' | 'persian';
  /** The months of that calendar. */
  readonly months: readonly string[];
  /** The months of that calendar, short. */
  readonly monthsShort: readonly string[];
  /** The Hijri months. */
  readonly hijriMonths: readonly string[];
  /** The days of the week, Sunday first. */
  readonly weekdays: readonly string[];
  /** The days of the week, short. */
  readonly weekdaysShort: readonly string[];
}

/** The names of the interface languages Chrome has none for: Hausa, Pashto and Uzbek. */
export const DATE_NAMES: Readonly<Record<string, DateNames>> = {
${text}
};
`,
);
