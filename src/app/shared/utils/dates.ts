import { DATE_NAMES } from '@shared/constants/date-names';
import { intlLocale } from './digits';

/** What writes a date: the platform's formatter, or ours for a language Chrome has no names for. */
export interface DateFormat {
  /**
   * Writes a date.
   *
   * @param date the date
   * @returns the text
   */
  format(date: Date): string;
  /**
   * The date in parts, for a time whose «ص» stands apart.
   *
   * @param date the date
   * @returns the parts; ours is one literal, for those three languages have no day period
   */
  formatToParts(date: Date): { /**
   *
   */
  readonly type: string; /**
   *
   */
  readonly value: string }[];
}

/** The few words around the names of a language. */
interface DateWords {
  /** This day. */
  readonly today: string;
  /** The day after. */
  readonly tomorrow: string;
  /** Two days or more from now, with `{n}`. */
  readonly inDays: string;
  /** What follows a Hijri year; none in Pashto, for which CLDR has only the Latin «AH». */
  readonly hijriEra: string;
}

/** The words of Hausa, Pashto and Uzbek, as CLDR has them. */
const WORDS: Readonly<Record<string, DateWords>> = {
  ha: { today: 'yau', tomorrow: 'gobe', inDays: 'a cikin kwanaki {n}', hijriEra: ' AH' },
  ps: { today: 'نن', tomorrow: 'سبا', inDays: 'په {n} ورځو کې', hijriEra: '' },
  uz: { today: 'bugun', tomorrow: 'ertaga', inDays: '{n} kundan keyin', hijriEra: ' hijriy' },
};

/**
 * Every date and time of the interface (never `Intl.DateTimeFormat` directly): the platform's own format, except in
 * Hausa, Pashto and Uzbek, whose names Chrome lacks. Those three are written the same way in every browser.
 *
 * @param lang the interface language
 * @param options which parts, as `Intl.DateTimeFormat` takes them
 * @param calendar the Hijri calendar, when the date is written in it
 * @returns the formatter
 */
export function dateFormat(lang: string, options: Intl.DateTimeFormatOptions, calendar?: 'islamic-umalqura'): DateFormat {
  const names = DATE_NAMES[lang];
  if (!names) {
    const extension = (calendar ? `-ca-${calendar}` : '') + (lang === 'ar' ? '-nu-arab' : '');
    const intl = new Intl.DateTimeFormat(lang + (extension && `-u${extension}`), options);
    // «5:06 PM» inside a line written from the right would be read «PM 5:06»: the time is set apart from its line.
    const timeAlone = lang === 'ur' && !!options.hour && !options.day && !options.weekday;
    return timeAlone ? { format: (date) => `\u2066${intl.format(date)}\u2069`, formatToParts: (date) => intl.formatToParts(date) } : intl;
  }
  // English gives the numbers of the day in the calendar asked for; only names and order are ours.
  const numbers = new Intl.DateTimeFormat(`en-u-ca-${calendar ?? names.calendar}-nu-latn`, { day: 'numeric', month: 'numeric', year: 'numeric' });
  const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  const months = calendar ? names.hijriMonths : options.month === 'short' ? names.monthsShort : names.months;
  const comma = lang === 'ps' ? '، ' : ', ';
  const format = (date: Date): string => {
    const parts = numbers.formatToParts(date);
    const get = (type: string): string => parts.find((p) => p.type === type)?.value.replace(/\D/g, '') ?? '';
    const day = [options.day && get('day'), options.month && months[Number(get('month')) - 1]].filter(Boolean).join(lang === 'uz' ? '-' : ' ');
    const year = options.year && get('year') + (calendar ? WORDS[lang].hijriEra : '');
    const text = [
      options.weekday && (options.weekday === 'long' ? names.weekdays : names.weekdaysShort)[date.getDay()],
      [day, year].filter(Boolean).join(lang === 'ps' || !options.day ? ' ' : comma),
      options.hour && clock.format(date),
    ];
    return digits(text.filter(Boolean).join(comma), lang);
  };
  return { format, formatToParts: (date) => [{ type: 'literal', value: format(date) }] };
}

/**
 * How far a day is, in the language's own words.
 *
 * @param days days from today, 0 or more
 * @param lang the interface language
 * @returns e.g. «اليوم», «غدًا», «خلال ٥ أيام»
 */
export function daysFromNow(days: number, lang: string): string {
  const words = WORDS[lang];
  if (!words) {
    return new Intl.RelativeTimeFormat(intlLocale(lang), { numeric: 'auto' }).format(days, 'day');
  }
  return days === 0 ? words.today : days === 1 ? words.tomorrow : digits(words.inDays.replace('{n}', String(days)), lang);
}

/**
 * The digits of a text we put together: Pashto writes ۰ – ۹.
 *
 * @param text the text
 * @param lang the interface language
 * @returns the text in the language's digits
 */
function digits(text: string, lang: string): string {
  return lang === 'ps' ? text.replace(/\d/g, (d) => String.fromCharCode(0x06f0 + Number(d))) : text;
}
