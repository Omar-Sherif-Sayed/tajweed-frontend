import { DtoBookText } from '@shared/schema/response/text';

/** The books of duas, ruqyah, the Names of Allah, the adhkar, the virtues and the books of knowledge by their code in the backend's addresses. */
export type BookCode =
  | 'DUA_KITAB_SUNNAH'
  | 'RUQYAH_KITAB_SUNNAH'
  | 'ASMA_SHARH'
  | 'ASMA_ZAJJAJ'
  | 'ASMA_KHATTABI'
  | 'ADHKAR_NAWAWI'
  | 'TIBB_NABAWI'
  | 'FADAIL_QURAN'
  | 'KALIM_TAYYIB'
  | 'DAWAT_KABIR'
  | 'FADAIL_NASAI'
  | 'YAWM_NASAI'
  | 'YAWM_SUNNI'
  | 'WABIL_SAYYIB'
  | 'DUA_TABARANI'
  | 'TIBYAN_NAWAWI'
  | 'BATH_NUSHUR'
  | 'TADHKIRA'
  | 'HADI_ARWAH'
  | 'TAKHWIF_NAR'
  | 'AHWAL_QUBUR'
  | 'SIRA_IBN_HISHAM'
  | 'ZAD_MAAD'
  | 'QISAS_ANBIYA'
  | 'TARIKH_KHULAFA'
  | 'SIWAN_HIKMA'
  | 'UDABA_YAQUT'
  | 'HUKAMA_QIFTI'
  | 'MUJIB_MARRAKUSHI'
  | 'UYUN_ANBA'
  | 'WAFAYAT_AYAN'
  | 'SIYAR_NUBALA'
  | 'TARIKH_ISLAM'
  | 'WAFI_SAFADI'
  | 'FAWAT_WAFAYAT'
  | 'IHATA_GHARNATA'
  | 'DURAR_KAMINA'
  | 'INBA_GHUMR'
  | 'HUSN_MUHADARA'
  | 'JABR_KHWARIZMI'
  | 'MANAZIR_HAYTHAM'
  | 'NUZHAT_IDRISI'
  | 'BULDAN_YAQUT'
  | 'TASHRIH_NAFIS'
  | 'JAMI_ULUM'
  | 'KABAIR_DHAHABI'
  | 'ITIQAD_BAYHAQI'
  | 'ISABA_IBN_HAJAR'
  | 'LUBAB_SUYUTI'
  | 'ASBAB_WAHIDI'
  | 'MADARIJ_SALIKIN'
  | 'SHUAB_IMAN'
  | 'SHAMAIL_TIRMIDHI';

/** What a book holds: the section it is shown in. */
export type BookKind = 'DUA' | 'RUQYAH' | 'NAMES' | 'ADHKAR' | 'VIRTUES' | 'KNOWLEDGE';

/** The printed book a text comes from (`DtoBookSource`) — shown with every answer. */
export interface DtoBookSource {
  /** The book's code. */
  readonly code: BookCode;
  /** What it holds. */
  readonly kind: BookKind;
  /** Its title. */
  readonly title: string;
  /** Its author. */
  readonly author: string;
  /** The printed edition its text and page numbers follow. */
  readonly edition: string;
  /** Where that edition can be read. */
  readonly sourceUrl: string;
  /** What allows its text to be used: the author's own notice, or a licence. */
  readonly notice: string;
}

/** A chapter in the list of its book (`DtoBookChapterSummary`). */
export interface DtoBookChapterSummary {
  /** Its place in the book, from 1. */
  readonly number: number;
  /** Its title as printed. */
  readonly title: string;
  /** The part of the book it stands in, or `null` when the book has none there. */
  readonly part: string | null;
  /** Its first page in the printed edition, or `null` when its text names none. */
  readonly page: number | null;
  /** How many numbered duas or points it holds. */
  readonly itemCount: number;
}

/** One of the Names of Allah as the book lists it (`DtoNameOfAllah`). */
export interface DtoNameOfAllah {
  /** The book's own number, from 1 to 99 or 100. */
  readonly number: number;
  /** The Name as the title of its entry writes it. */
  readonly name: string;
  /** The chapter that explains it; one chapter can explain several Names. */
  readonly chapter: number;
}

/** A book with the list of its chapters (`DtoBook`). */
export interface DtoBook {
  /** The book. */
  readonly source: DtoBookSource;
  /** Its chapters, in order. */
  readonly chapters: readonly DtoBookChapterSummary[];
  /** The Names of Allah it explains; empty for the other books. */
  readonly names: readonly DtoNameOfAllah[];
}

/** The books (`DtoBooks`). */
export interface DtoBooks {
  /** The books, in order. */
  readonly books: readonly DtoBook[];
}

/** A dua, a numbered point, a paragraph between them or a heading (`DtoBookItem`). */
export interface DtoBookItem {
  /** Its place in the chapter, from 1. */
  readonly position: number;
  /** The book's own number, or `null` for a paragraph or a heading. */
  readonly number: number | null;
  /** Whether it is a heading of the book inside the chapter. */
  readonly heading: boolean;
  /** Its page in the printed edition, or `null` when its text names none. */
  readonly page: number | null;
  /** Its text with its footnotes and Quran passages. */
  readonly body: DtoBookText;
  /** How many times it is said, or `null` when the book gives no single count. */
  readonly repeatCount: number | null;
  /** The book's own words for that count. */
  readonly repeatText: string | null;
}

/** One chapter with all it holds (`DtoBookChapter`). */
export interface DtoBookChapter {
  /** Its place in the book. */
  readonly number: number;
  /** Its title. */
  readonly title: string;
  /** The part of the book it stands in, or `null`. */
  readonly part: string | null;
  /** Its first page, or `null`. */
  readonly page: number | null;
  /** Its own text when it is prose, or the footnote of its title, or `null`. */
  readonly intro: DtoBookText | null;
  /** Its duas, points, paragraphs and headings, in order. */
  readonly items: readonly DtoBookItem[];
  /** The chapter before, or `null`. */
  readonly previous: number | null;
  /** The chapter after, or `null`. */
  readonly next: number | null;
  /** The book. */
  readonly source: DtoBookSource;
}

/** How many texts of a book answer a search (`DtoBookSearchCount`). */
export interface DtoBookSearchCount {
  /** The book: `HISN_ALMUSLIM`, or its code among the books of duas. */
  readonly book: string;
  /** Its title. */
  readonly title: string;
  /** Its author. */
  readonly author: string;
  /** The texts found in it, whatever book was chosen. */
  readonly count: number;
}

/** A dhikr, a hadith or a paragraph found, whole (`DtoBookSearchHit`). */
export interface DtoBookSearchHit {
  /** The book, as in {@link DtoBookSearchCount}. */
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
  readonly body: DtoBookText;
}

/** A page of what a search found in the books of adhkar (`DtoBookSearch`). */
export interface DtoBookSearch {
  /** The texts. */
  readonly hits: readonly DtoBookSearchHit[];
  /** The page, from 0. */
  readonly page: number;
  /** The page's size. */
  readonly size: number;
  /** How many were found in the book chosen, or in all. */
  readonly total: number;
  /** The books that hold any. */
  readonly counts: readonly DtoBookSearchCount[];
}
