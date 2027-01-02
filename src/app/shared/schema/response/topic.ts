import { DtoPassageAyah } from './text';
import { DtoCredit } from './credit';
import { BookCode } from './book';
import { DtoCollectionHadith, DtoHadithPlace } from './hadith';

/** A passage of the Quran in a subject, from the Tanzil text (`DtoTopicPassage`). */
export interface DtoTopicPassage {
  /** The surah. */
  readonly surah: number;
  /** Its Arabic name. */
  readonly surahName: string;
  /** The first ayah. */
  readonly ayahFrom: number;
  /** The last ayah. */
  readonly ayahTo: number;
  /** The ayahs, without the basmala that opens a surah. */
  readonly ayahs: readonly DtoPassageAyah[];
  /** The texts of «التفسير الميسر» on them, as stored (HTML); empty when they were not asked for. */
  readonly tafsir: readonly string[];
}

/** A subject by its name alone (`GET /v1/topics/names` — `DtoTopicName`). */
export interface DtoTopicName {
  /** Its code, used in the paths. */
  readonly code: string;
  /** Its Arabic name. */
  readonly nameAr: string;
}

/** A subject in the list (`DtoTopicSummary`). */
export interface DtoTopicSummary {
  /** Its code, used in the paths. */
  readonly code: string;
  /** Its Arabic name. */
  readonly nameAr: string;
  /** Its stations. */
  readonly stations: number;
  /** The hadiths of its chapters. */
  readonly hadiths: number;
  /** The passages of the Quran quoted in its chapters. */
  readonly passages: number;
  /** The passage it opens with, or null. */
  readonly opening: DtoTopicPassage | null;
}

/** A group of subjects (`DtoTopicGroup`). */
export interface DtoTopicGroup {
  /** Its code. */
  readonly code: string;
  /** Its Arabic name. */
  readonly nameAr: string;
  /** Its subjects. */
  readonly topics: readonly DtoTopicSummary[];
}

/** The groups that have a subject to show (`GET /v1/topics` — `DtoTopics`). */
export interface DtoTopics {
  /** The groups. */
  readonly groups: readonly DtoTopicGroup[];
}

/** A book in a subject or a station (`DtoTopicBook`). */
export interface DtoTopicBook {
  /** Its name in the paths of the collections. */
  readonly name: string;
  /** Its Arabic title. */
  readonly titleAr: string;
  /** Its English title, or null. */
  readonly titleEn: string | null;
  /** Its hadiths there. */
  readonly hadiths: number;
}

/** A station of a subject's path, counted (`DtoTopicStationSummary`). */
export interface DtoTopicStationSummary {
  /** Its place, from 1. */
  readonly position: number;
  /** Its title: words of the chapter title. */
  readonly title: string;
  /** Its hadiths. */
  readonly hadiths: number;
  /** The passages quoted in its chapters. */
  readonly passages: number;
  /** The books of its chapters. */
  readonly books: readonly DtoTopicBook[];
}

/** How many ayahs of a surah have an explanation that names the subject (`DtoTopicSurah`). */
export interface DtoTopicSurah {
  /** The surah. */
  readonly surah: number;
  /** The ayahs. */
  readonly ayahs: number;
}

/** A subject whole (`GET /v1/topics/{code}` — `DtoTopic`). */
export interface DtoTopic {
  /** The subject. */
  readonly topic: DtoTopicSummary;
  /** The Arabic name of its group. */
  readonly groupNameAr: string;
  /** Its path. */
  readonly stations: readonly DtoTopicStationSummary[];
  /** Its books, the two Sahihs first. */
  readonly books: readonly DtoTopicBook[];
  /** The book of explanation that names it, or null. */
  readonly tafsirName: string | null;
  /** The surahs whose explanation names it. */
  readonly surahs: readonly DtoTopicSurah[];
  /** The subjects linked to it. */
  readonly links: readonly DtoTopicSummary[];
}

/** One page of the ayahs whose explanation names a subject (`GET /v1/topics/{code}/ayahs` — `DtoTopicPassagePage`). */
export interface DtoTopicPassagePage {
  /** The book of explanation that names it. */
  readonly tafsirName: string;
  /** The passages, in the order of the mushaf. */
  readonly passages: readonly DtoTopicPassage[];
  /** The page, from 0. */
  readonly page: number;
  /** The page's size. */
  readonly size: number;
  /** The passages in all. */
  readonly total: number;
  /** Whose copy of the book it is. */
  readonly credit: DtoCredit;
}

/** The words of a chapter in one language, as its source gives them (`DtoHadithChapterText`). */
export interface DtoHadithChapterText {
  /** The language code. */
  readonly language: string;
  /** Its number in the book, or null. */
  readonly number: string | null;
  /** Its title (HTML), or null. */
  readonly title: string | null;
  /** What the author says at its start (HTML), or null. */
  readonly intro: string | null;
}

/** A chapter of a book of hadith, whole (`DtoHadithChapter`). */
export interface DtoHadithChapter {
  /** The book it is in. */
  readonly place: DtoHadithPlace;
  /** Its title and its opening words, Arabic first. */
  readonly texts: readonly DtoHadithChapterText[];
  /** Its hadiths, in the book's order. */
  readonly hadiths: readonly DtoCollectionHadith[];
}

/** A chapter of a scholar's book, by its title (`DtoTopicScholarChapter`). */
export interface DtoTopicScholarChapter {
  /** The book's code. */
  readonly book: BookCode;
  /** The book's title. */
  readonly bookTitle: string;
  /** Its author. */
  readonly author: string;
  /** The chapter's place in the book. */
  readonly number: number;
  /** The chapter's title. */
  readonly title: string;
}

/** A chapter of a scholar's book in a station, or some texts of one (`DtoTopicScholarPlace`). */
export interface DtoTopicScholarPlace extends DtoTopicScholarChapter {
  /** The place in the chapter of the first text meant, or `null` for the whole chapter. */
  readonly itemFrom: number | null;
  /** The place of the last one, or `null`. */
  readonly itemTo: number | null;
  /** The first words of the first text, or `null` for the whole chapter. */
  readonly opening: string | null;
}

/** A station whole (`GET /v1/topics/{code}/stations/{position}` — `DtoTopicStation`). */
export interface DtoTopicStation {
  /** Its subject. */
  readonly topic: DtoTopicSummary;
  /** Its place, from 1. */
  readonly position: number;
  /** Its title. */
  readonly title: string;
  /** The titles of all the stations, in order. */
  readonly path: readonly string[];
  /** The passages quoted in its chapters, in the order they are quoted in. */
  readonly quoted: readonly DtoTopicPassage[];
  /** The book of explanation, or null. */
  readonly tafsirName: string | null;
  /** The passages whose explanation names the station, without those of `quoted`. */
  readonly explained: readonly DtoTopicPassage[];
  /** The chapters of the books of hadith, whole. */
  readonly chapters: readonly DtoHadithChapter[];
  /** The chapters of the scholars' books, or some texts of them, by the years their authors died in. */
  readonly scholars: readonly DtoTopicScholarPlace[];
  /** The subjects this station leads to. */
  readonly links: readonly DtoTopicSummary[];
  /** Whose copies the texts are. */
  readonly credits: readonly DtoCredit[];
}
