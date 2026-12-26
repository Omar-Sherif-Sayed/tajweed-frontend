/** The book of the adhkar and its two sources (`DtoAdhkarSource`) — shown with every answer. */
export interface DtoAdhkarSource {
  /** The book's title. */
  readonly title: string;
  /** Its author. */
  readonly author: string;
  /** The book on its author's official site, where its PDF is published. */
  readonly bookUrl: string;
  /** The same book on sunnah.com. */
  readonly sunnahComUrl: string;
  /** What the book's own notice allows. */
  readonly notice: string;
}

/** A footnote of the book (`DtoAdhkarFootnote`): its takhrij or a note, as printed. */
export interface DtoAdhkarFootnote {
  /** Its mark, `page:marker` — written `⟦page:marker⟧` in the text. */
  readonly mark: string;
  /** The footnote. */
  readonly text: string;
}

/** One ayah, or its quoted part, from the Tanzil text (`DtoAdhkarAyah`). */
export interface DtoAdhkarAyah {
  /** Its number in its surah. */
  readonly number: number;
  /** Its words. */
  readonly text: string;
  /** Whether the words begin at the ayah's start. */
  readonly fromStart: boolean;
  /** Whether they reach its end — where its number is shown. */
  readonly toEnd: boolean;
}

/** A Quran passage of the book, shown from the Tanzil text in place of the n-th ﴿ ﴾ (`DtoAdhkarQuran`). */
export interface DtoAdhkarQuran {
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
  readonly ayahs: readonly DtoAdhkarAyah[];
}

/** A text of the book with its footnotes and Quran passages (`DtoAdhkarText`). */
export interface DtoAdhkarText {
  /** The text as printed, with `⟦page:marker⟧` marks and ﴿ ﴾ passages. */
  readonly text: string;
  /** Its footnotes, in the order of their marks. */
  readonly footnotes: readonly DtoAdhkarFootnote[];
  /** Its Quran passages, in order. */
  readonly quran: readonly DtoAdhkarQuran[];
  /**
   * Whether the text or a footnote holds words of the Quran outside ﴿ ﴾ (four in a row of one ayah): its tashkeel is
   * then never hidden. Missing from a backend older than this field — read as `true`.
   */
  readonly quranWording?: boolean;
}

/** The same dhikr on sunnah.com (`DtoDhikrSunnah`). */
export interface DtoDhikrSunnah {
  /** Its number in sunnah.com's «Hisn al-Muslim». */
  readonly number: string;
  /** Its page on sunnah.com. */
  readonly url: string;
  /** sunnah.com's English translation (HTML as received), or `null` until fetched. */
  readonly english: string | null;
}

/** One dhikr (`DtoDhikr`). */
export interface DtoDhikr {
  /** Its number in the book. */
  readonly number: number;
  /** Its number inside its chapter, or `null` when the chapter has one. */
  readonly numberInChapter: number | null;
  /** Its page in the official PDF. */
  readonly page: number;
  /** Its text. */
  readonly body: DtoAdhkarText;
  /** How many times it is said, or `null` when the book gives no single count. */
  readonly repeatCount: number | null;
  /** The book's own words for that count. */
  readonly repeatText: string | null;
  /** The dhikr on sunnah.com. */
  readonly sunnah: DtoDhikrSunnah | null;
}

/** A part of the book in its list (`DtoAdhkarChapterSummary`). */
export interface DtoAdhkarChapterSummary {
  /** -1 the preface, 0 «فضل الذكر», 1 – 132 the chapters. */
  readonly number: number;
  /** Its title as printed. */
  readonly title: string;
  /** Its first page. */
  readonly page: number;
  /** How many adhkar it holds. */
  readonly itemCount: number;
}

/** The parts of the book (`DtoAdhkarChapters`). */
export interface DtoAdhkarChapters {
  /** The parts, in the book's order. */
  readonly chapters: readonly DtoAdhkarChapterSummary[];
  /** The book and its sources. */
  readonly source: DtoAdhkarSource;
}

/** One part with its adhkar (`DtoAdhkarChapter`). */
export interface DtoAdhkarChapter {
  /** Its number. */
  readonly number: number;
  /** Its title. */
  readonly title: string;
  /** Its first page. */
  readonly page: number;
  /** Its own text (the preface, «فضل الذكر»), or `null`. */
  readonly intro: DtoAdhkarText | null;
  /** Its adhkar. */
  readonly items: readonly DtoDhikr[];
  /** The part before, or `null`. */
  readonly previous: number | null;
  /** The part after, or `null`. */
  readonly next: number | null;
  /** The book and its sources. */
  readonly source: DtoAdhkarSource;
}

/** A virtue the book states (`DtoAdhkarVirtue`, F29). */
export interface DtoAdhkarVirtue {
  /** Its place in the list. */
  readonly position: number;
  /** Where it comes from. */
  readonly kind: 'FADL_AL_DHIKR' | 'CHAPTER' | 'FOOTNOTE' | 'ITEM';
  /** The part it is in. */
  readonly chapter: number;
  /** That part's title. */
  readonly chapterTitle: string;
  /** The dhikr it comes from or belongs to, or `null` for «فضل الذكر». */
  readonly item: number | null;
  /** Its text. */
  readonly body: DtoAdhkarText;
}

/** The virtues the book states (`DtoAdhkarVirtues`). */
export interface DtoAdhkarVirtues {
  /** The virtues, in order. */
  readonly virtues: readonly DtoAdhkarVirtue[];
  /** The book and its sources. */
  readonly source: DtoAdhkarSource;
}

/** How many texts of a book answer a search (`DtoAdhkarBookCount`). */
export interface DtoAdhkarBookCount {
  /** The book: `HISN_ALMUSLIM`, or its code among the books of duas. */
  readonly book: string;
  /** Its title. */
  readonly title: string;
  /** Its author. */
  readonly author: string;
  /** The texts found in it, whatever book was chosen. */
  readonly count: number;
}

/** A dhikr, a hadith or a paragraph found, whole (`DtoAdhkarSearchHit`). */
export interface DtoAdhkarSearchHit {
  /** The book, as in {@link DtoAdhkarBookCount}. */
  readonly book: string;
  /** Its chapter's place in the book. */
  readonly chapter: number;
  /** Its chapter's title. */
  readonly chapterTitle: string;
  /** The book's own number, or `null`. */
  readonly number: number | null;
  /** Its page in the printed edition, or `null`. */
  readonly page: number | null;
  /** Its text with its footnotes and Quran passages. */
  readonly body: DtoAdhkarText;
}

/** A page of what a search found in the books of adhkar (`DtoAdhkarSearch`). */
export interface DtoAdhkarSearch {
  /** The texts. */
  readonly hits: readonly DtoAdhkarSearchHit[];
  /** The page, from 0. */
  readonly page: number;
  /** The page's size. */
  readonly size: number;
  /** How many were found in the book chosen, or in all. */
  readonly total: number;
  /** The books that hold any. */
  readonly counts: readonly DtoAdhkarBookCount[];
}
