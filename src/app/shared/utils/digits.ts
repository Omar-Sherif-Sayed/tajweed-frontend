/**
 * The digits of the interface (the author, 2026-12-25): in Arabic every number is written «١٢٣», like the mushaf and its
 * ayah numbers; each other language keeps the digits of its own locale. Texts of the sources (tafsir, hadith, adhkar)
 * are shown verbatim and never pass here.
 */

/** Where Chrome lacks a language's numbers, the language that writes them the same way (checked against CLDR in the test). */
const NUMBERS_AS: Readonly<Record<string, string>> = { ha: 'en', ps: 'fa', uz: 'ru' };

/**
 * The locales a number formatter of the interface takes. Dates, times and days from now go through `dates.ts`.
 *
 * @param lang the interface language
 * @returns the locales in order, e.g. `['ar-u-nu-arab', 'en']`
 */
export function intlLocale(lang: string): string[] {
  return [lang === 'ar' ? 'ar-u-nu-arab' : (NUMBERS_AS[lang] ?? lang), 'en'];
}

/** The number formats already made. */
const FORMATS = new Map<string, Intl.NumberFormat>();

/**
 * A number format, made once: making one is slow, and a page of the mushaf writes hundreds of numbers.
 *
 * @param locales the locales in order (`intlLocale`), or `ar-EG` for the mushaf's own digits
 * @param options the format's options
 * @returns the format
 */
export function numberFormat(locales: string | string[], options: Intl.NumberFormatOptions = {}): Intl.NumberFormat {
  const name = JSON.stringify([locales, options]);
  let format = FORMATS.get(name);
  if (!format) {
    format = new Intl.NumberFormat(locales, options);
    FORMATS.set(name, format);
  }
  return format;
}

/**
 * A distance in the interface language.
 *
 * @param value how many
 * @param unit the unit
 * @param lang the interface language
 * @returns e.g. «١٫٢ كيلومتر»; Hausa, Pashto and Uzbek take the sign, «1.2 km»
 */
export function localDistance(value: number, unit: 'meter' | 'kilometer', lang: string): string {
  const maximumFractionDigits = unit === 'meter' ? 0 : 1;
  return lang in NUMBERS_AS
    ? `${numberFormat(intlLocale(lang), { maximumFractionDigits }).format(value)} ${unit === 'meter' ? 'm' : 'km'}`
    : numberFormat(intlLocale(lang), { style: 'unit', unit, maximumFractionDigits }).format(value);
}

/** A length of time where Chrome lacks the language's. */
const UNITS: Readonly<Record<string, Readonly<Record<'minute' | 'year', string>>>> = {
  ha: { minute: 'minti {n}', year: 'shekara {n}' },
  ps: { minute: '{n} دقیقې', year: '{n} کاله' },
  uz: { minute: '{n} daqiqa', year: '{n} yil' },
};

/**
 * A length of time in the interface language, its noun in the form the number asks for.
 *
 * @param value how many
 * @param unit the unit
 * @param lang the interface language
 * @returns e.g. «٣ دقائق», «12 years»
 */
export function localDuration(value: number, unit: 'minute' | 'year', lang: string): string {
  return lang in UNITS
    ? UNITS[lang][unit].replace('{n}', numberFormat(intlLocale(lang)).format(value))
    : numberFormat(intlLocale(lang), { style: 'unit', unit, unitDisplay: 'long' }).format(value);
}

/**
 * A moment of a recording in the interface's digits, hours only when there are any.
 *
 * @param ms milliseconds
 * @param lang the interface language
 * @returns e.g. «٤:٠٧», «1:02:03»
 */
export function localClock(ms: number, lang: string): string {
  const all = Math.max(0, Math.floor(ms / 1000));
  const parts = [Math.floor(all / 3600), Math.floor(all / 60) % 60, all % 60];
  const shown = parts[0] > 0 ? parts : parts.slice(1);
  return shown
    .map((n, i) => numberFormat(intlLocale(lang), { minimumIntegerDigits: i === 0 ? 1 : 2, useGrouping: false }).format(n))
    .join(':');
}

/**
 * Digits already inside a label (a recording's year) or a typed number, in the interface's digits.
 *
 * @param text the text
 * @param lang the interface language
 * @returns for Arabic, 0 – 9 as ٠ – ٩ and a decimal point between digits as «٫»; otherwise the same text
 */
export function localDigits(text: string, lang: string): string {
  if (lang !== 'ar') {
    return text;
  }
  return text.replace(/(?<=\d)\.(?=\d)/g, '٫').replace(/\d/g, (d) => String.fromCharCode(0x0660 + Number(d)));
}

/**
 * A typed number in the form `Number()` reads, whichever keyboard it came from.
 *
 * @param text what the visitor typed, e.g. «٢٫٥»
 * @returns the number with 0 – 9 and a point; anything else is left out
 */
export function plainNumber(text: string): string {
  return text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/٫/g, '.')
    .replace(/−/g, '-')
    .replace(/[^\d.-]/g, '');
}
