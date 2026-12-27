import { DtoReciter, DtoRecitationSummary, RecitationStyle } from '@shared/schema/response/reciter';

/** The languages that show the reciters' Arabic names (the others show their English names). */
const ARABIC_NAMES: readonly string[] = ['ar', 'ur', 'fa', 'ps'];

/** One recitation of a list, with what is written for it: «محمود خليل الحصري · معلّم». */
export interface RecitationOption {
  /** The recitation's id. */
  readonly value: number;
  /** The reciter and the recitation. */
  readonly label: string;
}

/**
 * Whether the reciters are named in Arabic in an interface language.
 *
 * @param lang - the interface language
 * @returns `true` for the languages written in the Arabic script
 */
export function arabicNames(lang: string): boolean {
  return ARABIC_NAMES.includes(lang);
}

/**
 * The reciters in the alphabetical order of the names shown (the author, 2026-12-28). A space counts for nothing:
 * the catalogue writes both «عبد المجيب» and «عبدالمجيد».
 *
 * @param reciters - the catalogue
 * @param lang - the interface language
 * @returns the reciters, in order
 */
export function sortReciters(reciters: readonly DtoReciter[], lang: string): DtoReciter[] {
  const arabic = arabicNames(lang);
  // Chrome does not know the order of every language (Pashto, Hausa): then that of the script of the names.
  const order = new Intl.Collator([lang, arabic ? 'ar' : 'en'], { ignorePunctuation: true, numeric: true });
  const name = (r: DtoReciter): string => (arabic ? r.nameAr : r.nameEn);
  return [...reciters].sort((a, b) => order.compare(name(a), name(b)));
}

/**
 * The recitations that can be heard from an ayah to an ayah beside the text: in Hafs, as the text shown, with all the
 * surahs, and with ayah files or timings; the reciters in alphabetical order.
 *
 * @param reciters - the catalogue
 * @param lang - the interface language
 * @param word - a text of the player in the interface language: a style's name, or `perAyah`
 * @param chosen - a recitation to offer in any case: the one already chosen
 * @returns the recitations for a list
 */
export function ayahRecitations(
  reciters: readonly DtoReciter[],
  lang: string,
  word: (key: RecitationStyle | 'perAyah') => string,
  chosen: number | null = null,
): RecitationOption[] {
  const arabic = arabicNames(lang);
  const fits = (x: DtoRecitationSummary): boolean => !x.listeningOnly && x.complete && (x.hasTimings || x.provider === 'EVERYAYAH');
  return sortReciters(reciters, lang).flatMap((r) =>
    r.recitations
      .filter((x) => fits(x) || x.id === chosen)
      .map((x) => ({
        value: x.id,
        label: [
          arabic ? r.nameAr : r.nameEn,
          x.style ? word(x.style) : arabic ? x.nameAr : x.nameEn,
          // Two recitations of one reciter can have the same style; a label of its own says it already.
          ...(x.style && x.provider === 'EVERYAYAH' ? [word('perAyah')] : []),
          // The riwayah is said when it is not that of the text shown.
          ...(x.listeningOnly ? [arabic ? x.riwayah.nameAr : x.riwayah.nameEn] : []),
        ].join(' · '),
      })),
  );
}
