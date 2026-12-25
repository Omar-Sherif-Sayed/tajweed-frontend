/**
 * The digits of the interface (the author, 2026-12-25): in Arabic every number is written «١٢٣», like the mushaf and its
 * ayah numbers; each other language keeps the digits of its own locale. Texts of the sources (tafsir, hadith, adhkar)
 * are shown verbatim and never pass here.
 */

/**
 * The locales every `Intl` formatter of the interface takes, so that dates, times and numbers agree on their digits.
 * English follows the language with the same calendar: Chrome has no data for Hausa and Pashto, and would otherwise
 * use the browser's own language and calendar, so a Hijri date came out Gregorian.
 *
 * @param lang the interface language
 * @param calendar a calendar other than the locale's own, e.g. `islamic-umalqura`
 * @returns the locales in order, e.g. `['ps-u-ca-islamic-umalqura', 'en-u-ca-islamic-umalqura']`
 */
export function intlLocale(lang: string, calendar?: string): string[] {
  const own = (calendar ? `-ca-${calendar}` : '') + (lang === 'ar' ? '-nu-arab' : '');
  return [lang + (own && `-u${own}`), calendar ? `en-u-ca-${calendar}` : 'en'];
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
