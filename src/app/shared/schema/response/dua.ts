import { DtoAdhkarText } from '@shared/schema/response/adhkar';

/** The books of duas, ruqyah, the Names of Allah, the adhkar, the virtues and the books of knowledge by their code in the backend's addresses. */
export type DuaBookCode =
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
  | 'KABAIR_DHAHABI';

/** What a book holds: the section it is shown in. */
export type DuaBookKind = 'DUA' | 'RUQYAH' | 'NAMES' | 'ADHKAR' | 'VIRTUES' | 'KNOWLEDGE';

/** The printed book a text comes from (`DtoDuaSource`) — shown with every answer. */
export interface DtoDuaSource {
  /** The book's code. */
  readonly code: DuaBookCode;
  /** What it holds. */
  readonly kind: DuaBookKind;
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

/** A chapter in the list of its book (`DtoDuaChapterSummary`). */
export interface DtoDuaChapterSummary {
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

/** One of the Names of Allah as the book lists it (`DtoDuaName`). */
export interface DtoDuaName {
  /** The book's own number, from 1 to 99 or 100. */
  readonly number: number;
  /** The Name as the title of its entry writes it. */
  readonly name: string;
  /** The chapter that explains it; one chapter can explain several Names. */
  readonly chapter: number;
}

/** A book with the list of its chapters (`DtoDuaBook`). */
export interface DtoDuaBook {
  /** The book. */
  readonly source: DtoDuaSource;
  /** Its chapters, in order. */
  readonly chapters: readonly DtoDuaChapterSummary[];
  /** The Names of Allah it explains; empty for the other books. */
  readonly names: readonly DtoDuaName[];
}

/** The books (`DtoDuaBooks`). */
export interface DtoDuaBooks {
  /** The books, in order. */
  readonly books: readonly DtoDuaBook[];
}

/** A dua, a numbered point, a paragraph between them or a heading (`DtoDuaItem`). */
export interface DtoDuaItem {
  /** Its place in the chapter, from 1. */
  readonly position: number;
  /** The book's own number, or `null` for a paragraph or a heading. */
  readonly number: number | null;
  /** Whether it is a heading of the book inside the chapter. */
  readonly heading: boolean;
  /** Its page in the printed edition, or `null` when its text names none. */
  readonly page: number | null;
  /** Its text with its footnotes and Quran passages. */
  readonly body: DtoAdhkarText;
  /** How many times it is said, or `null` when the book gives no single count. */
  readonly repeatCount: number | null;
  /** The book's own words for that count. */
  readonly repeatText: string | null;
}

/** One chapter with all it holds (`DtoDuaChapter`). */
export interface DtoDuaChapter {
  /** Its place in the book. */
  readonly number: number;
  /** Its title. */
  readonly title: string;
  /** The part of the book it stands in, or `null`. */
  readonly part: string | null;
  /** Its first page, or `null`. */
  readonly page: number | null;
  /** Its own text when it is prose, or the footnote of its title, or `null`. */
  readonly intro: DtoAdhkarText | null;
  /** Its duas, points, paragraphs and headings, in order. */
  readonly items: readonly DtoDuaItem[];
  /** The chapter before, or `null`. */
  readonly previous: number | null;
  /** The chapter after, or `null`. */
  readonly next: number | null;
  /** The book. */
  readonly source: DtoDuaSource;
}
