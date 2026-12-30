import { inject } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { SHELVES } from '@component/books/library';
import { DtoLifeBook, DtoLifeGroup, DtoLifeSummary, LifePartName } from '@shared/schema/response/life';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { stripMarks } from '@shared/utils/tashkeel';

/** The words an unhurried reader reads in a minute. */
const WORDS_A_MINUTE = 180;

/** The caliphs' years in the words of Safina, in their order: he left the last one's without a number («وعلي كذا»). */
export const CALIPH_YEARS: readonly (number | null)[] = [2, 10, 12, null];

/** The names the caliphs are called by, by their codes. */
export const CALIPH_NAMES: Readonly<Record<string, string>> = { 'abu-bakr': 'أبو بكر', umar: 'عمر', uthman: 'عثمان', ali: 'علي' };

/** How the names of the women among the Companions begin. */
const WOMEN = ['خديجة', 'عائشة', 'أم ', 'زينب', 'سودة', 'حفصة', 'جويرية', 'صفية', 'ميمونة', 'فاطمة', 'هند'];

/** How the names begin that take the dual: two persons, or a Companion whose father was one. */
const TWO = [
  'الحسن', 'أسامة بن زيد', 'عبد الله بن عمر', 'عبد الله بن عباس', 'عبد الله بن الزبير', 'عبد الله بن جعفر', 'جابر بن', 'عمار بن', 'معاوية',
];

/**
 * The words said after a name, never left out (tajweed-docs, feature-notes §8.11).
 *
 * @param part the part of the Lives
 * @param name the Arabic name
 * @returns the words, or an empty text for an event
 */
export function honorific(part: LifePartName, name: string): string {
  const begins = (list: readonly string[]) => list.some((l) => name.startsWith(l));
  switch (part) {
    case 'prophets':
      return name === 'محمد' ? 'ﷺ' : 'عليه السلام';
    case 'companions':
      return begins(TWO) ? 'رضي الله عنهما' : begins(WOMEN) ? 'رضي الله عنها' : 'رضي الله عنه';
    case 'scholars':
      return name.startsWith('بنو ') ? 'رحمهم الله' : 'رحمه الله';
    default:
      return '';
  }
}

/** An address inside the site, without the language. */
export interface BookLink {
  /** Its path. */
  readonly path: readonly string[];
  /** Its query. */
  readonly query: Readonly<Record<string, string>>;
}

/**
 * Where a book of a scholar is read.
 *
 * @param book the book
 * @returns its address, or `null` for a book this version does not know
 */
export function bookLink(book: DtoLifeBook): BookLink | null {
  if (book.kind === 'COLLECTION') {
    return { path: ['hadith', 'collections', book.code], query: {} };
  }
  if (book.kind === 'TAFSIR') {
    return { path: ['quran', '1'], query: { tafsir: book.code } };
  }
  const list = SHELVES.flatMap((s) => Object.entries(s.books)).find(([, code]) => code === book.code)?.[0];
  return list ? { path: ['books'], query: { list } } : null;
}

/**
 * How long a text takes to read.
 *
 * @param words its words
 * @returns the minutes, one at least
 */
export function minutes(words: number): number {
  return Math.max(1, Math.round(words / WORDS_A_MINUTE));
}

/**
 * The words of a text between two of its phrases, as it writes them.
 *
 * @param text the text, with its marks
 * @param from the phrase it begins with, without marks
 * @param to the phrase it ends with, without marks
 * @returns the words, or an empty text when a phrase is not there
 */
export function wordsBetween(text: string, from: string, to: string): string {
  const words = text.split(/\s+/);
  const plain = words.map((w) => stripMarks(w));
  const at = (phrase: string, start: number) => {
    const p = phrase.split(' ');
    return plain.findIndex((_, i) => i >= start && p.every((w, k) => plain[i + k] === w));
  };
  const first = at(from, 0);
  const last = first < 0 ? -1 : at(to, first);
  return last < 0 ? '' : words.slice(first, last + to.split(' ').length).join(' ');
}

/**
 * How many times a prophet's name stands in the Quran.
 *
 * @param life the prophet
 * @returns the times
 */
export function timesNamed(life: DtoLifeSummary): number {
  return life.surahs.reduce((n, s) => n + s.ayahs, 0);
}

/**
 * How many chapters of the Seerah a stage has.
 *
 * @param stage the stage
 * @returns the chapters
 */
export function stageChapters(stage: DtoLifeGroup): number {
  return stage.chapterFrom === null || stage.chapterTo === null ? 0 : stage.chapterTo - stage.chapterFrom + 1;
}

/** The names of the groups in the interface language. */
export interface GroupNames {
  /** The whole name. */
  readonly whole: (group: DtoLifeGroup) => string;
  /** The name under a narrow column. */
  readonly short: (group: DtoLifeGroup) => string;
}

/**
 * The names of the groups. The Arabic ones come with the groups; the others are texts of the interface, and the years of the Hijrah are
 * numbers. Call it where `inject` works.
 *
 * @returns the names
 */
export function injectGroupNames(): GroupNames {
  const translate = inject(TranslateService);
  const settings = inject(SettingsService);
  const text = (key: string, arabic: string) => {
    const found: string = translate.instant(key);
    return found === key ? arabic : found;
  };
  const year = (group: DtoLifeGroup) => (group.code.startsWith('year-') ? localNumber(Number(group.code.slice(5)), settings.preferences().lang) : null);
  const whole = (group: DtoLifeGroup) => {
    const n = year(group);
    if (settings.preferences().lang === 'ar') {
      return group.nameAr;
    }
    return n === null ? text(group.code === 'caliphs' ? 'feature.f22' : `lives.group.${group.code}`, group.nameAr) : translate.instant('lives.year', { n });
  };
  return { whole, short: (group) => year(group) ?? whole(group) };
}
