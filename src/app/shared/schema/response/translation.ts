/** Where a translation of the meanings comes from — shown with every text of it. */
export interface DtoTranslationSource {
  /** The Quran Foundation's resource id. */
  readonly id: number;
  /** Its name. */
  readonly name: string;
  /** The translator. */
  readonly translator: string;
  /** The interface language it serves. */
  readonly language: string;
  /** Its page on QuranEnc, which reviews it, or `null`. */
  readonly quranEncUrl: string | null;
  /** Who it is kept from. */
  readonly provider: string;
  /** The provider's site. */
  readonly providerUrl: string;
}

/** An ayah's translation, as received (its footnote marks included). */
export interface DtoAyahTranslation {
  /** The ayah's number in its surah. */
  readonly ayahNumber: number;
  /** The text. */
  readonly text: string;
}

/** A surah's translation in the request's language (`GET /v1/surahs/{n}/translation`). */
export interface DtoSurahTranslation {
  /** The surah. */
  readonly surahNumber: number;
  /** The source, or `null` when the language has no translation. */
  readonly source: DtoTranslationSource | null;
  /** The ayahs' translations, in order. */
  readonly ayahs: readonly DtoAyahTranslation[];
}
