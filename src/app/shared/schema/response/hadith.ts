import { DtoCredit } from './credit';

/** A word and its meaning, as HadeethEnc gives it (`DtoWordMeaning`). */
export interface DtoWordMeaning {
  /** The word. */
  readonly word: string;
  /** Its meaning. */
  readonly meaning: string;
}

/** A hadith in one language (`DtoHadithText`) — shown whole, as received (HadeethEnc's condition and ours). */
export interface DtoHadithText {
  /** Its language. */
  readonly language: string;
  /** Its title. */
  readonly title: string;
  /** The hadith. */
  readonly hadeeth: string;
  /** What comes before it, if anything. */
  readonly hadeethIntro: string | null;
  /** Who reported it. */
  readonly attribution: string | null;
  /** Its grade — never shown apart from the hadith. */
  readonly grade: string | null;
  /** Its explanation. */
  readonly explanation: string | null;
  /** Its benefits. */
  readonly hints: readonly string[];
  /** Word meanings. */
  readonly wordsMeanings: readonly DtoWordMeaning[];
  /** Its reference. */
  readonly reference: string | null;
}

/** A hadith (`GET /v1/hadiths/{id}` — `DtoHadith`). */
export interface DtoHadith {
  /** Its id on HadeethEnc. */
  readonly id: number;
  /** The Arabic, always. */
  readonly arabic: DtoHadithText;
  /** The request's language, when HadeethEnc publishes it. */
  readonly translation: DtoHadithText | null;
  /** Its categories. */
  readonly categoryIds: readonly number[];
  /** Its page on HadeethEnc — linked on every hadith screen (their condition). */
  readonly sourceUrl: string;
  /** «موسوعة الأحاديث النبوية — HadeethEnc.com». */
  readonly credit: DtoCredit;
}

/** A category (`DtoHadithCategory`) — a tree through `parentId`. */
export interface DtoHadithCategory {
  /** Its id. */
  readonly id: number;
  /** Its parent, or `null`. */
  readonly parentId: number | null;
  /** Its title. */
  readonly title: string;
  /** The title's language. */
  readonly titleLanguage: string;
  /** How many hadiths. */
  readonly hadithCount: number;
}

/** The categories (`GET /v1/hadith-categories` — `DtoHadithCategories`). */
export interface DtoHadithCategories {
  /** The categories. */
  readonly categories: readonly DtoHadithCategory[];
  /** The credit. */
  readonly credit: DtoCredit;
}

/** A hadith in a list (`DtoHadithSummary`). */
export interface DtoHadithSummary {
  /** Its id. */
  readonly id: number;
  /** Its title. */
  readonly title: string;
  /** The title's language. */
  readonly titleLanguage: string;
  /** Its grade in Arabic as HadeethEnc states it (e.g. «صحيح»), or `null`. */
  readonly grade: string | null;
}

/** A page of a category's hadiths (`DtoHadithPage`). */
export interface DtoHadithPage {
  /** The category. */
  readonly categoryId: number;
  /** The hadiths. */
  readonly hadiths: readonly DtoHadithSummary[];
  /** The page, from 0. */
  readonly page: number;
  /** The page size. */
  readonly size: number;
  /** How many in all. */
  readonly total: number;
  /** The credit. */
  readonly credit: DtoCredit;
}

/** One of sunnah.com's hadith collections (`DtoHadithCollection`). */
export interface DtoHadithCollection {
  /** sunnah.com's name of it (`bukhari`), used in the paths. */
  readonly name: string;
  /** Its Arabic title, or null. */
  readonly titleAr: string | null;
  /** Its English title, or null. */
  readonly titleEn: string | null;
  /** sunnah.com's short English introduction (HTML), or null. */
  readonly shortIntroEn: string | null;
  /** Whether its books have chapters. */
  readonly hasChapters: boolean;
  /** The hadiths stored. */
  readonly hadithCount: number;
  /** The hadiths sunnah.com says it has, or null. */
  readonly totalHadith: number | null;
}

/** The collections (`GET /v1/hadith-collections` — `DtoHadithCollections`). */
export interface DtoHadithCollections {
  /** The collections that have hadiths stored, in sunnah.com's order. */
  readonly collections: readonly DtoHadithCollection[];
  /** sunnah.com's credit. */
  readonly credit: DtoCredit;
}

/** A book of a collection (`DtoHadithBook`). */
export interface DtoHadithBook {
  /** sunnah.com's number of it (a text). */
  readonly number: string;
  /** Its Arabic name, or null. */
  readonly nameAr: string | null;
  /** Its English name, or null. */
  readonly nameEn: string | null;
  /** The first hadith's number, or null. */
  readonly hadithStartNumber: number | null;
  /** The last hadith's number, or null. */
  readonly hadithEndNumber: number | null;
  /** The hadiths stored. */
  readonly hadithCount: number;
}

/** The books of a collection (`GET /v1/hadith-collections/{name}/books` — `DtoHadithBooks`). */
export interface DtoHadithBooks {
  /** The collection. */
  readonly collection: DtoHadithCollection;
  /** Its books, in sunnah.com's order. */
  readonly books: readonly DtoHadithBook[];
  /** sunnah.com's credit. */
  readonly credit: DtoCredit;
}

/** A grade and the scholar who gave it, as sunnah.com states it (`DtoHadithGrade`). */
export interface DtoHadithGrade {
  /** The scholar, or null. */
  readonly gradedBy: string | null;
  /** The grade. */
  readonly grade: string;
}

/** A hadith of a collection in one language (`DtoCollectionHadithText`). */
export interface DtoCollectionHadithText {
  /** The language code. */
  readonly language: string;
  /** The chapter's number, or null. */
  readonly chapterNumber: string | null;
  /** The chapter's title, or null. */
  readonly chapterTitle: string | null;
  /** The text (HTML as received). */
  readonly body: string;
  /** Every grade, in sunnah.com's order. */
  readonly grades: readonly DtoHadithGrade[];
  /** sunnah.com's id of this text, or null. */
  readonly urn: number | null;
}

/** A hadith of a collection (`DtoCollectionHadith`). */
export interface DtoCollectionHadith {
  /** Its number in the collection (a text: `1`, `8a`). */
  readonly number: string;
  /** Its chapter's id, or null. */
  readonly chapterKey: string | null;
  /** Its texts, Arabic first. */
  readonly texts: readonly DtoCollectionHadithText[];
  /** Its page on sunnah.com. */
  readonly sourceUrl: string;
}

/** One page of the hadiths of a book (`GET …/books/{book}/hadiths` — `DtoCollectionHadithPage`). */
export interface DtoCollectionHadithPage {
  /** The collection. */
  readonly collection: DtoHadithCollection;
  /** The book. */
  readonly book: DtoHadithBook;
  /** The hadiths of the page. */
  readonly hadiths: readonly DtoCollectionHadith[];
  /** The page, from 0. */
  readonly page: number;
  /** The page's size. */
  readonly size: number;
  /** The hadiths of the book. */
  readonly total: number;
  /** sunnah.com's credit. */
  readonly credit: DtoCredit;
}
