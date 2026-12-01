import { DtoReciter, DtoRecitationSummary, RecitationStyle } from '@shared/schema/response/reciter';
import { matchesSearch } from './search-key';

/**
 * The words a style is found by, in Arabic and in the usual Latin spellings, besides its name in the interface
 * language — so «المعلم», «مجود» or «murattal» find their mushafs whatever the interface language.
 */
const STYLE_WORDS: Readonly<Record<RecitationStyle, string>> = {
  MURATTAL: 'مرتل المرتل المصحف المرتل murattal',
  MUJAWWAD: 'مجود المجود المصحف المجود mujawwad',
  MUALLIM: 'معلم المعلم المصحف المعلم muallim mualim',
};

/**
 * The text a recitation is found by: its reciter's names, its own label, its style, its riwayah (with its rawi and
 * qari) and its provider.
 *
 * @param reciter - its reciter
 * @param r - the recitation
 * @param styleName - the style's name in the interface language, if any
 * @returns every searchable word, joined
 */
export function recitationSearchText(reciter: DtoReciter, r: DtoRecitationSummary, styleName: string): string {
  return [
    reciter.nameAr,
    reciter.nameEn,
    r.nameAr,
    r.nameEn,
    r.style ? STYLE_WORDS[r.style] : '',
    styleName,
    r.riwayah.nameAr,
    r.riwayah.nameEn,
    r.riwayah.rawiAr,
    r.riwayah.qariAr,
    r.provider === 'EVERYAYAH' ? 'EveryAyah' : 'mp3quran',
  ].join(' ');
}

/**
 * The reciters the visitor searched for (the author, 2026-12-01): by the sheikh's name, the mushaf (murattal, mujawwad,
 * muallim) or the riwayah (Hafs an Asim, Warsh an Nafi …), every word in any order. A reciter keeps only his
 * recitations that match; one without any is left out.
 *
 * @param reciters - the catalogue
 * @param query - what the visitor typed
 * @param styleName - a style's name in the interface language
 * @returns the reciters that match, with their matching recitations
 */
export function filterReciters(
  reciters: readonly DtoReciter[],
  query: string,
  styleName: (style: RecitationStyle) => string,
): DtoReciter[] {
  if (!query.trim()) {
    return [...reciters];
  }
  return reciters
    .map((reciter) => ({
      ...reciter,
      recitations: reciter.recitations.filter((r) =>
        matchesSearch(recitationSearchText(reciter, r, r.style ? styleName(r.style) : ''), query),
      ),
    }))
    .filter((reciter) => reciter.recitations.length > 0);
}
