import { DtoQuranPassage } from './text';
import { DtoCredit } from './credit';

/** A word and its meaning, as HadeethEnc gives it (`DtoHadithWordMeaning`). */
export interface DtoHadithWordMeaning {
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
  readonly wordsMeanings: readonly DtoHadithWordMeaning[];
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

/** The printed edition of a collection that is not sunnah.com's (`DtoHadithEdition`). */
export interface DtoHadithEdition {
  /** The book's author. */
  readonly author: string;
  /** Who narrates it from him, or null. */
  readonly narrator: string | null;
  /** The edition the text follows. */
  readonly edition: string;
  /** The page of its copy. */
  readonly sourceUrl: string;
  /** Its licence, and what was left out of it. */
  readonly notice: string;
}

/** A hadith collection: one of sunnah.com's, or a book of its own edition (`DtoHadithCollection`). */
export interface DtoHadithCollection {
  /** Its name (`bukhari`, `muwatta-yahya`), used in the paths. */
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
  /** Its edition when it is not sunnah.com's; null, or missing from an older backend, for sunnah.com's. */
  readonly edition?: DtoHadithEdition | null;
}

/** A scholar's commentary on a collection, read under its hadiths (`DtoHadithCommentary`). */
export interface DtoHadithCommentary {
  /** Its code: `FATH_BARI` … */
  readonly code: string;
  /** Its title. */
  readonly title: string;
  /** Its author. */
  readonly author: string;
  /** The hijri year its author died. */
  readonly authorDied: number;
  /** The name of the collection it explains. */
  readonly collection: string;
  /** How many of its hadiths it explains here. */
  readonly hadiths: number;
}

/** The collections (`GET /v1/hadith-collections` — `DtoHadithCollections`). */
export interface DtoHadithCollections {
  /** The collections that have hadiths stored, in sunnah.com's order. */
  readonly collections: readonly DtoHadithCollection[];
  /** The commentaries on them, by the years their authors died; missing from an older backend. */
  readonly commentaries?: readonly DtoHadithCommentary[];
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
  /** The text: sunnah.com's HTML as received, or a book's own plain text with its Quran between ﴿ ﴾. */
  readonly body: string;
  /** Every grade, in sunnah.com's order. */
  readonly grades: readonly DtoHadithGrade[];
  /** sunnah.com's id of this text, or null. */
  readonly urn: number | null;
  /** The Quran passages of a plain text; null, or missing from an older backend, for sunnah.com's HTML. */
  readonly quran?: readonly DtoQuranPassage[] | null;
}

/** A hadith of a collection (`DtoCollectionHadith`). */
export interface DtoCollectionHadith {
  /** Its number in the collection (a text: `1`, `8a`), or null when it has none. */
  readonly number: string | null;
  /** Its chapter's id, or null. */
  readonly chapterKey: string | null;
  /** Its texts, Arabic first. */
  readonly texts: readonly DtoCollectionHadithText[];
  /** Its page on sunnah.com, or its book's page when the book is not sunnah.com's. */
  readonly sourceUrl: string;
  /** Its page in the printed edition, or null. */
  readonly page?: number | null;
  /** The key its explanations are asked for with; null, or missing from an older backend, when no book here explains it. */
  readonly explained?: number | null;
}

/** A passage of an explanation (`DtoHadithExplanationPassage`). */
export interface DtoHadithExplanationPassage {
  /** The hadith's number as the book prints it, or null for what it says of the whole chapter. */
  readonly number: number | null;
  /** Its volume, or null. */
  readonly volume: number | null;
  /** Its page, or null. */
  readonly page: number | null;
  /** The text, a line break between paragraphs. */
  readonly text: string;
}

/** What one book says of a hadith (`DtoHadithExplanation`). */
export interface DtoHadithExplanation {
  /** The book's code: `HADEETHENC`, `FATH_BARI` … */
  readonly code: string;
  /** Its title. */
  readonly title: string;
  /** Its author, or null. */
  readonly author: string | null;
  /** The hijri year its author died, or null. */
  readonly authorDied: number | null;
  /** The edition the text follows, or null. */
  readonly edition: string | null;
  /** The language of the passages. */
  readonly language: string;
  /** Its page: the hadith's own on HadeethEnc, or the book's. */
  readonly sourceUrl: string;
  /** Its passages: those on the hadith itself first, then those on its chapter. */
  readonly passages: readonly DtoHadithExplanationPassage[];
}

/** The explanations of a hadith (`GET /v1/hadith-collections/explanations/{key}` — `DtoHadithExplanations`). */
export interface DtoHadithExplanations {
  /** HadeethEnc's short one first, then the commentaries by the years their authors died. */
  readonly explanations: readonly DtoHadithExplanation[];
}

/** Where a hadith stands: a book of a collection (`DtoHadithPlace`). */
export interface DtoHadithPlace {
  /** The collection's name, used in the paths. */
  readonly collection: string;
  /** Its Arabic title, or null. */
  readonly titleAr: string | null;
  /** Its English title, or null. */
  readonly titleEn: string | null;
  /** The book. */
  readonly book: DtoHadithBook;
}

/** A hadith found, whole (`DtoHadithSearchHit`). */
export interface DtoHadithSearchHit {
  /** Its collection and book. */
  readonly place: DtoHadithPlace;
  /** The hadith. */
  readonly hadith: DtoCollectionHadith;
}

/** How many hadiths of a collection a search found (`DtoHadithSearchCount`). */
export interface DtoHadithSearchCount {
  /** The collection's name. */
  readonly collection: string;
  /** The hadiths found in it. */
  readonly count: number;
}

/** One page of a search in the collections (`GET /v1/hadith-collections/search` — `DtoHadithSearch`). */
export interface DtoHadithSearch {
  /** The hadiths: the words together first, then every word apart. */
  readonly hits: readonly DtoHadithSearchHit[];
  /** The books whose name answers the search; on the first page only. */
  readonly books: readonly DtoHadithPlace[];
  /** The results of each collection, whatever collection was chosen. */
  readonly counts: readonly DtoHadithSearchCount[];
  /** The page, from 0. */
  readonly page: number;
  /** The page's size. */
  readonly size: number;
  /** The hadiths found. */
  readonly total: number;
  /** sunnah.com's credit. */
  readonly credit: DtoCredit;
}

/** The Names of Allah as one hadith lists them (`DtoHadithNameList`). */
export interface DtoHadithNameList {
  /** The hadith, whole, with its place. */
  readonly source: DtoHadithSearchHit;
  /** The Names, as the book writes them and in its order. */
  readonly names: readonly string[];
  /** The same narration in another book, with that book's grade. */
  readonly alsoIn: readonly DtoHadithSearchHit[];
}

/** The hadiths that list the Names (`GET /v1/hadith-collections/names-of-allah` — `DtoHadithNameLists`). */
export interface DtoHadithNameLists {
  /** One for each hadith. */
  readonly lists: readonly DtoHadithNameList[];
  /** sunnah.com's credit. */
  readonly credit: DtoCredit;
}

/** One page of a search in the encyclopedia (`GET /v1/hadiths/search` — `DtoHadithSummaryPage`). */
export interface DtoHadithSummaryPage {
  /** The hadiths. */
  readonly hadiths: readonly DtoHadithSummary[];
  /** The page, from 0. */
  readonly page: number;
  /** The page's size. */
  readonly size: number;
  /** The hadiths found. */
  readonly total: number;
  /** HadeethEnc's credit. */
  readonly credit: DtoCredit;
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
