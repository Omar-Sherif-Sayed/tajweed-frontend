import { DtoCredit } from './credit';
import { BookCode } from './book';
import { DtoHadithSearchHit } from './hadith';
import { DtoHadithChapter, DtoTopicPassage, DtoTopicScholarChapter, DtoTopicSurah } from './topic';

/** The parts of the Lives as the addresses name them; the Caliphs are a group of the Companions. */
export type LifePartName = 'prophets' | 'seerah' | 'companions' | 'scholars';

/** A group of a part: a stage of the Seerah, a group of Companions or of scholars (`DtoLifeGroup`). */
export interface DtoLifeGroup {
  /** Its code, unique in the part. */
  readonly code: string;
  /** Its Arabic name. */
  readonly nameAr: string;
  /** Its first chapter of Ibn Hisham, or null. */
  readonly chapterFrom: number | null;
  /** Its last chapter there, or null. */
  readonly chapterTo: number | null;
}

/** The date of an event in the words of a book (`DtoLifeDate`). */
export interface DtoLifeDate {
  /** The book's code. */
  readonly book: BookCode;
  /** Its author. */
  readonly author: string;
  /** The words, as the book has them. */
  readonly words: string;
}

/** A book, by where it is read (`DtoLifeBook`). */
export interface DtoLifeBook {
  /** What it is. */
  readonly kind: 'COLLECTION' | 'BOOK' | 'TAFSIR';
  /** The collection's name, the book's code or the tafsir's id. */
  readonly code: string;
  /** Its Arabic title. */
  readonly titleAr: string;
}

/** A life by its name alone (`DtoLifeName`). */
export interface DtoLifeName {
  /** Its code, unique in the part. */
  readonly code: string;
  /** Its Arabic name: a person's, or the title of the event's chapter. */
  readonly nameAr: string;
}

/** A part of the lives, with the name of each (`GET /v1/lives/names` — `DtoLifePartNames`). */
export interface DtoLifePartNames {
  /** Its name in the addresses. */
  readonly part: LifePartName;
  /** Its lives, in order. */
  readonly lives: readonly DtoLifeName[];
}

/** A life, counted (`DtoLifeSummary`). */
export interface DtoLifeSummary extends DtoLifeName {
  /** The Hijri year of death, or null when no source here records it. */
  readonly diedAh: number | null;
  /** The codes of its groups. */
  readonly groups: readonly string[];
  /** The hadiths of its chapters. */
  readonly hadiths: number;
  /** Its chapters in the scholars' books. */
  readonly chapters: number;
  /** How many times the name stands in each surah; empty but for the prophets. */
  readonly surahs: readonly DtoTopicSurah[];
  /** The dates of an event. */
  readonly dates: readonly DtoLifeDate[];
  /** A scholar's books here; for the others the books its chapters are of. */
  readonly books: readonly DtoLifeBook[];
}

/** A part of the Lives (`DtoLifePart`). */
export interface DtoLifePart {
  /** Its name in the addresses. */
  readonly part: LifePartName;
  /** Its groups, in order. */
  readonly groups: readonly DtoLifeGroup[];
  /** Its lives, in order. */
  readonly lives: readonly DtoLifeSummary[];
}

/** Every life (`GET /v1/lives` — `DtoLives`). */
export interface DtoLives {
  /** The parts. */
  readonly parts: readonly DtoLifePart[];
}

/** A kinship the Quran states (`DtoLifeLink`). */
export interface DtoLifeLink {
  /** The code of the first. */
  readonly life: string;
  /** His Arabic name. */
  readonly lifeName: string;
  /** The code of the other. */
  readonly linked: string;
  /** His Arabic name. */
  readonly linkedName: string;
  /** What the other is to the first. */
  readonly kind: 'CHILD' | 'BROTHER';
  /** The ayah that states it. */
  readonly passage: DtoTopicPassage;
}

/** A hadith a group opens with (`DtoLifeGroupHadith`). */
export interface DtoLifeGroupHadith {
  /** The group's code. */
  readonly group: string;
  /** The hadith, whole. */
  readonly hadith: DtoHadithSearchHit;
}

/** A part with what its page shows (`GET /v1/lives/{part}` — `DtoLifePartPage`). */
export interface DtoLifePartPage {
  /** The part. */
  readonly part: DtoLifePart;
  /** The hadiths its groups open with. */
  readonly hadiths: readonly DtoLifeGroupHadith[];
  /** The kinships between its lives. */
  readonly links: readonly DtoLifeLink[];
  /** Chapters by their titles: those of Ibn Kathir of no prophet here, all those of Ibn Hisham, or those that list Companions. */
  readonly chapters: readonly DtoTopicScholarChapter[];
}

/** A chapter of a scholar's book in a life (`DtoLifeChapter`). */
export interface DtoLifeChapter extends DtoTopicScholarChapter {
  /** The words it begins with. */
  readonly opening: string;
  /** How many words it has. */
  readonly words: number;
}

/** A place of the Quran, without its text (`DtoLifePlace`). */
export interface DtoLifePlace {
  /** The surah. */
  readonly surah: number;
  /** Its Arabic name. */
  readonly surahName: string;
  /** The first ayah. */
  readonly ayahFrom: number;
  /** The last ayah. */
  readonly ayahTo: number;
}

/** A passage with its explanation (`GET /v1/lives/passages/{surah}/{from}/{to}` — `DtoLifePassage`). */
export interface DtoLifePassage {
  /** The book of explanation, or null. */
  readonly tafsirName: string | null;
  /** The passage. */
  readonly passage: DtoTopicPassage;
  /** Whose copy the explanation is. */
  readonly credit: DtoCredit;
}

/** A life, whole (`GET /v1/lives/{part}/{code}` — `DtoLife`). */
export interface DtoLife {
  /** Its part. */
  readonly part: LifePartName;
  /** The life, counted. */
  readonly life: DtoLifeSummary;
  /** Its groups. */
  readonly groups: readonly DtoLifeGroup[];
  /** Its place in the part, from 1. */
  readonly position: number;
  /** The lives of the part. */
  readonly total: number;
  /** The events of the same stage; empty but for the Seerah. */
  readonly path: readonly DtoLifeName[];
  /** The life before it, or null. */
  readonly previous: DtoLifeName | null;
  /** The life after it, or null. */
  readonly next: DtoLifeName | null;
  /** The ayahs in which a prophet's name stands, with their explanation. */
  readonly named: readonly DtoTopicPassage[];
  /** The places of the Quran its first scholar quotes in these chapters. */
  readonly quoted: readonly DtoLifePlace[];
  /** Its chapters in the books of hadith, whole. */
  readonly hadithChapters: readonly DtoHadithChapter[];
  /** Its chapters in the scholars' books. */
  readonly chapters: readonly DtoLifeChapter[];
  /** The kinships the Quran states of him. */
  readonly links: readonly DtoLifeLink[];
  /** The book of explanation, or null. */
  readonly tafsirName: string | null;
  /** Whose copies the texts are. */
  readonly credits: readonly DtoCredit[];
}
