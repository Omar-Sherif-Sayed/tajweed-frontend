/** A footnote of the book (`DtoBookFootnote`): its takhrij or a note, as printed. */
export interface DtoBookFootnote {
  /** Its mark, `page:marker` — written `⟦page:marker⟧` in the text. */
  readonly mark: string;
  /** The footnote. */
  readonly text: string;
}

/** One ayah, or its quoted part, from the Tanzil text (`DtoPassageAyah`). */
export interface DtoPassageAyah {
  /** Its number in its surah. */
  readonly number: number;
  /** Its words. */
  readonly text: string;
  /** Whether the words begin at the ayah's start. */
  readonly fromStart: boolean;
  /** Whether they reach its end — where its number is shown. */
  readonly toEnd: boolean;
}

/** A Quran passage of the book, shown from the Tanzil text in place of the n-th ﴿ ﴾ (`DtoQuranPassage`). */
export interface DtoQuranPassage {
  /** Which ﴿ ﴾ of the text, from 1. */
  readonly occurrence: number;
  /** The surah's number. */
  readonly surah: number;
  /** Its Arabic name. */
  readonly surahName: string;
  /** The first ayah. */
  readonly ayahFrom: number;
  /** The last ayah. */
  readonly ayahTo: number;
  /** The ayahs. */
  readonly ayahs: readonly DtoPassageAyah[];
}

/** A text of the book with its footnotes and Quran passages (`DtoBookText`). */
export interface DtoBookText {
  /** The text as printed, with `⟦page:marker⟧` marks and ﴿ ﴾ passages. */
  readonly text: string;
  /** Its footnotes, in the order of their marks. */
  readonly footnotes: readonly DtoBookFootnote[];
  /** Its Quran passages, in order. */
  readonly quran: readonly DtoQuranPassage[];
  /**
   * Whether the text or a footnote holds words of the Quran outside ﴿ ﴾ (four in a row of one ayah): its tashkeel is
   * then never hidden. Missing from a backend older than this field — read as `true`.
   */
  readonly quranWording?: boolean;
}
