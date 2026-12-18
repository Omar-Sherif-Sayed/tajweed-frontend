/** Where a translation of the meanings comes from — shown with every text of it. */
export interface DtoTranslationSource {
  /** Our id of the translation. */
  readonly id: number;
  /** Who it is kept from: `QURANENC` or `QURAN_FOUNDATION`. */
  readonly provider: string;
  /** The source as credited: «QuranEnc.com» or «Quran Foundation». */
  readonly providerName: string;
  /** The source's site. */
  readonly providerUrl: string;
  /** Its name, as the source gives it. */
  readonly name: string;
  /** The translator, as the source describes it. */
  readonly translator: string;
  /** The interface language it serves. */
  readonly language: string;
  /** Its version, as QuranEnc lists it, or `null`. */
  readonly version: string | null;
  /** When QuranEnc last updated it (ISO-8601), or `null`. */
  readonly updatedAt: string | null;
  /** Its page on QuranEnc (for the Quran Foundation's: the page that reviewed it), or `null`. */
  readonly quranEncUrl: string | null;
}

/** An ayah's translation, as received (its footnote marks included). */
export interface DtoAyahTranslation {
  /** The ayah's number in its surah. */
  readonly ayahNumber: number;
  /** The text; empty when the source has none for this ayah. */
  readonly text: string;
  /** The translator's notes behind the marks, as received (QuranEnc), or `null`. */
  readonly footnotes: string | null;
}

/** One translation of a surah, with its source. */
export interface DtoTranslation {
  /** Where it comes from. */
  readonly source: DtoTranslationSource;
  /** Every ayah of the surah, in order. */
  readonly ayahs: readonly DtoAyahTranslation[];
}

/**
 * Every kept translation of a surah in the request's language (`GET /v1/surahs/{n}/translations`) — one per source,
 * shown as tabs side by side (the author, 2026-12-18).
 */
export interface DtoSurahTranslations {
  /** The surah. */
  readonly surahNumber: number;
  /** The translations; empty when the language has none. */
  readonly translations: readonly DtoTranslation[];
}
