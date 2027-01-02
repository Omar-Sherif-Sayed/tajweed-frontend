/**
 * The form of a label that a typed search is compared with, in every list of the interface (the author, 2026-12-01:
 * every drop-down list searchable; the reciters searchable by name, mushaf and riwayah). Only interface labels are
 * tidied here — never the Quran text, whose search is the backend's (§8.1).
 *
 * In order: Unicode compatibility form, so «ﻻ» and «لا» or full-width letters compare equal; Latin accents removed
 * («Mishary», «Alafasy» and «Al-Afasy» still differ — that is the label's own spelling); lower case; Arabic tashkeel,
 * the small alef and tatweel removed; أ إ آ ٱ → ا, ى → ي, ة → ه, ؤ → و, ئ → ي; Arabic-Indic and Persian digits → 0 – 9;
 * every run of punctuation and spaces → one space.
 *
 * @param text - a label or what the visitor typed
 * @returns the tidied text
 */
export function searchKey(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/\u00ad/g, '')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[\u064b-\u065f]|\u0670|\u0640|[\u06d6-\u06ed]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064a')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064a')
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06f0-\u06f9]/g, (d) => String(d.charCodeAt(0) - 0x06f0))
    .replace(/[\s\p{P}\p{S}]+/gu, ' ')
    .trim();
}

/**
 * Whether a label matches what the visitor typed: every word typed is found in the label, in any order.
 *
 * @param label - the label, or several labels joined (a reciter's name, his mushaf, its riwayah)
 * @param query - what the visitor typed
 * @returns `true` for an empty query
 */
export function matchesSearch(label: string, query: string): boolean {
  const q = searchKey(query);
  if (!q) {
    return true;
  }
  const key = searchKey(label);
  return q.split(' ').every((word) => key.includes(word));
}
