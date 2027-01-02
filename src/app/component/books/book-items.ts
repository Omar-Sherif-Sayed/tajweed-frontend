import { DtoBook, DtoBookChapterSummary, DtoBookItem, DtoNameOfAllah, BookCode } from '@shared/schema/response/book';
import { bookPlainText } from '@shared/utils/book-text';
import { matchesSearch } from '@shared/utils/search-key';

/** Where a book is shown. */
export interface BookSection {
  /** Its path under the language. */
  readonly path: string;
  /** The text key of its title. */
  readonly title: string;
}

/** Each book's section. */
export const BOOK_SECTIONS: Readonly<Record<BookCode, BookSection>> = {
  DUA_KITAB_SUNNAH: { path: 'duas', title: 'feature.f23' },
  RUQYAH_KITAB_SUNNAH: { path: 'ruqyah', title: 'feature.f38' },
  ASMA_SHARH: { path: 'names', title: 'feature.f39' },
  ASMA_ZAJJAJ: { path: 'names', title: 'feature.f39' },
  ASMA_KHATTABI: { path: 'names', title: 'feature.f39' },
  ADHKAR_NAWAWI: { path: 'adhkar', title: 'feature.f12' },
  TIBB_NABAWI: { path: 'ruqyah', title: 'feature.f38' },
  FADAIL_QURAN: { path: 'virtues', title: 'nav.virtues' },
  KALIM_TAYYIB: { path: 'adhkar', title: 'feature.f12' },
  DAWAT_KABIR: { path: 'duas', title: 'feature.f23' },
  FADAIL_NASAI: { path: 'virtues', title: 'nav.virtues' },
  YAWM_NASAI: { path: 'adhkar', title: 'feature.f12' },
  YAWM_SUNNI: { path: 'adhkar', title: 'feature.f12' },
  WABIL_SAYYIB: { path: 'adhkar', title: 'feature.f12' },
  DUA_TABARANI: { path: 'duas', title: 'feature.f23' },
  TIBYAN_NAWAWI: { path: 'virtues', title: 'nav.virtues' },
  BATH_NUSHUR: { path: 'books', title: 'feature.f14' },
  TADHKIRA: { path: 'books', title: 'feature.f14' },
  HADI_ARWAH: { path: 'books', title: 'feature.f14' },
  TAKHWIF_NAR: { path: 'books', title: 'feature.f14' },
  AHWAL_QUBUR: { path: 'books', title: 'feature.f14' },
  SIRA_IBN_HISHAM: { path: 'books', title: 'feature.f14' },
  ZAD_MAAD: { path: 'books', title: 'feature.f14' },
  QISAS_ANBIYA: { path: 'books', title: 'feature.f14' },
  TARIKH_KHULAFA: { path: 'books', title: 'feature.f14' },
  SIWAN_HIKMA: { path: 'books', title: 'feature.f14' },
  UDABA_YAQUT: { path: 'books', title: 'feature.f14' },
  HUKAMA_QIFTI: { path: 'books', title: 'feature.f14' },
  MUJIB_MARRAKUSHI: { path: 'books', title: 'feature.f14' },
  UYUN_ANBA: { path: 'books', title: 'feature.f14' },
  WAFAYAT_AYAN: { path: 'books', title: 'feature.f14' },
  SIYAR_NUBALA: { path: 'books', title: 'feature.f14' },
  TARIKH_ISLAM: { path: 'books', title: 'feature.f14' },
  WAFI_SAFADI: { path: 'books', title: 'feature.f14' },
  FAWAT_WAFAYAT: { path: 'books', title: 'feature.f14' },
  IHATA_GHARNATA: { path: 'books', title: 'feature.f14' },
  DURAR_KAMINA: { path: 'books', title: 'feature.f14' },
  INBA_GHUMR: { path: 'books', title: 'feature.f14' },
  HUSN_MUHADARA: { path: 'books', title: 'feature.f14' },
  JABR_KHWARIZMI: { path: 'books', title: 'feature.f14' },
  MANAZIR_HAYTHAM: { path: 'books', title: 'feature.f14' },
  NUZHAT_IDRISI: { path: 'books', title: 'feature.f14' },
  BULDAN_YAQUT: { path: 'books', title: 'feature.f14' },
  TASHRIH_NAFIS: { path: 'books', title: 'feature.f14' },
  JAMI_ULUM: { path: 'books', title: 'feature.f14' },
  KABAIR_DHAHABI: { path: 'books', title: 'feature.f14' },
  ITIQAD_BAYHAQI: { path: 'books', title: 'feature.f14' },
  ISABA_IBN_HAJAR: { path: 'books', title: 'feature.f14' },
  LUBAB_SUYUTI: { path: 'books', title: 'feature.f14' },
  ASBAB_WAHIDI: { path: 'books', title: 'feature.f14' },
  MADARIJ_SALIKIN: { path: 'books', title: 'feature.f14' },
  SHUAB_IMAN: { path: 'books', title: 'feature.f14' },
  SHAMAIL_TIRMIDHI: { path: 'books', title: 'feature.f14' },
};

/** The books that explain the Names beside the first one, by their name in the address (`?list=`), in the order they are shown. */
export const NAME_BOOKS: Readonly<Record<string, BookCode>> = {
  zajjaj: 'ASMA_ZAJJAJ',
  khattabi: 'ASMA_KHATTABI',
};

/** The books of adhkar beside «حصن المسلم», by their name in the address (`?list=`), in the order they are shown. */
export const ADHKAR_BOOKS: Readonly<Record<string, BookCode>> = {
  nawawi: 'ADHKAR_NAWAWI',
  kalim: 'KALIM_TAYYIB',
  yawm: 'YAWM_NASAI',
  sunni: 'YAWM_SUNNI',
  wabil: 'WABIL_SAYYIB',
};

/** The books of duas beside al-Qahtani's, by their name in the address (`?list=`), in the order they are shown. */
export const DUA_BOOKS: Readonly<Record<string, BookCode>> = {
  bayhaqi: 'DAWAT_KABIR',
  tabarani: 'DUA_TABARANI',
};

/** The books of ruqyah and medicine beside al-Qahtani's, by their name in the address (`?list=`). */
export const RUQYAH_BOOKS: Readonly<Record<string, BookCode>> = {
  tibb: 'TIBB_NABAWI',
};

/** The books of virtues beside HadeethEnc and «حصن المسلم», by their name in the address (`?list=`), in the order they are shown. */
export const VIRTUE_BOOKS: Readonly<Record<string, BookCode>> = {
  ibnkathir: 'FADAIL_QURAN',
  nasai: 'FADAIL_NASAI',
  tibyan: 'TIBYAN_NAWAWI',
};

/** The books of knowledge (F14), by their name in the address (`?list=`): those of the hereafter, those of the Lives, then the biographies of the scholars, then the books of the other sciences, each by the years their authors died in. */
export const KNOWLEDGE_BOOKS: Readonly<Record<string, BookCode>> = {
  bath: 'BATH_NUSHUR',
  tadhkira: 'TADHKIRA',
  hadi: 'HADI_ARWAH',
  takhwif: 'TAKHWIF_NAR',
  ahwal: 'AHWAL_QUBUR',
  hisham: 'SIRA_IBN_HISHAM',
  zad: 'ZAD_MAAD',
  qisas: 'QISAS_ANBIYA',
  khulafa: 'TARIKH_KHULAFA',
  siwan: 'SIWAN_HIKMA',
  udaba: 'UDABA_YAQUT',
  hukama: 'HUKAMA_QIFTI',
  mujib: 'MUJIB_MARRAKUSHI',
  uyun: 'UYUN_ANBA',
  wafayat: 'WAFAYAT_AYAN',
  siyar: 'SIYAR_NUBALA',
  islam: 'TARIKH_ISLAM',
  wafi: 'WAFI_SAFADI',
  fawat: 'FAWAT_WAFAYAT',
  ihata: 'IHATA_GHARNATA',
  durar: 'DURAR_KAMINA',
  inba: 'INBA_GHUMR',
  husn: 'HUSN_MUHADARA',
  jabr: 'JABR_KHWARIZMI',
  manazir: 'MANAZIR_HAYTHAM',
  nuzhat: 'NUZHAT_IDRISI',
  buldan: 'BULDAN_YAQUT',
  tashrih: 'TASHRIH_NAFIS',
  jami: 'JAMI_ULUM',
  kabair: 'KABAIR_DHAHABI',
  itiqad: 'ITIQAD_BAYHAQI',
  isaba: 'ISABA_IBN_HAJAR',
  wahidi: 'ASBAB_WAHIDI',
  lubab: 'LUBAB_SUYUTI',
  madarij: 'MADARIJ_SALIKIN',
  shuab: 'SHUAB_IMAN',
  shamail: 'SHAMAIL_TIRMIDHI',
};

/** «حصن المسلم» in the backend's search. */
export const HISN = 'HISN_ALMUSLIM';

/** Every book that stands beside a section's first one: their texts are from the OpenITI corpus, but those of {@link WIKISOURCE}. */
const BESIDE: Readonly<Record<string, BookCode>> = { ...NAME_BOOKS, ...ADHKAR_BOOKS, ...DUA_BOOKS, ...RUQYAH_BOOKS, ...VIRTUE_BOOKS, ...KNOWLEDGE_BOOKS };

/**
 * The name in the address (`?list=`) of a book that stands beside a section's first one.
 *
 * @param code the book's code
 * @returns the name, or `null` for a section's first book
 */
export function listOf(code: string): string | null {
  return Object.keys(BESIDE).find((l) => BESIDE[l] === code) ?? null;
}

/** The books whose text is from Wikisource. */
const WIKISOURCE: readonly string[] = ['JABR_KHWARIZMI'];

/**
 * The text key of what allows a book's text to be used.
 *
 * @param code the book's code
 * @returns the key: Wikisource's licence, that of the OpenITI corpus, or al-Qahtani's own notice
 */
export function noticeOf(code: string): string {
  if (WIKISOURCE.includes(code)) {
    return 'books.wikisource';
  }
  return listOf(code) ? 'names.openiti' : 'book.notice';
}

/** A book beside a section's first one, with its name in the address. */
export interface ListedBook {
  /** Its name in the address. */
  readonly list: string;
  /** The book. */
  readonly book: DtoBook;
}

/**
 * The books of a section that the backend has, in the order they are shown.
 *
 * @param names the section's books by their name in the address
 * @param books the backend's books, when they are read
 * @returns those there are
 */
export function booksBeside(names: Readonly<Record<string, BookCode>>, books: readonly DtoBook[] | undefined): readonly ListedBook[] {
  return Object.entries(names).flatMap(([list, code]) => {
    const book = books?.find((b) => b.source.code === code);
    return book ? [{ list, book }] : [];
  });
}

/** The books an address can name, by the book of its route. */
const LISTED: Readonly<Partial<Record<BookCode, Readonly<Record<string, BookCode>>>>> = {
  ASMA_SHARH: NAME_BOOKS,
  ADHKAR_NAWAWI: ADHKAR_BOOKS,
  DUA_KITAB_SUNNAH: DUA_BOOKS,
  RUQYAH_KITAB_SUNNAH: RUQYAH_BOOKS,
  FADAIL_QURAN: VIRTUE_BOOKS,
  BATH_NUSHUR: KNOWLEDGE_BOOKS,
};

/**
 * The books that stand beside a section's own, by their name in the address.
 *
 * @param book the section's book, from the route
 * @returns the books, none when the section has one book only
 */
export function booksOf(book: BookCode): Readonly<Record<string, BookCode>> {
  return LISTED[book] ?? {};
}

/**
 * The book of a section that the address asks for by its name.
 *
 * @param book the section's book, from the route
 * @param list what the address asks for (`?list=`)
 * @returns the book, or `undefined` when the section has none of that name
 */
export function listedBook(book: BookCode, list: string | undefined): BookCode | undefined {
  const books = booksOf(book);
  return list !== undefined && Object.hasOwn(books, list) ? books[list] : undefined;
}

/** Chapters that follow each other in one part of their book. */
export interface ChapterPart {
  /** The part's title, or `null` for chapters that stand in none. */
  readonly title: string | null;
  /** Its chapters shown. */
  readonly chapters: readonly DtoBookChapterSummary[];
}

/**
 * A book's chapters under its parts, in its order: those whose title, or whose part's title, answers a search.
 *
 * @param chapters the chapters
 * @param query what the visitor typed
 * @returns the parts that hold any
 */
export function chapterParts(chapters: readonly DtoBookChapterSummary[], query: string): readonly ChapterPart[] {
  const parts: ChapterPart[] = [];
  for (const c of chapters) {
    if (!matchesChapter(c, query)) {
      continue;
    }
    const last = parts.at(-1);
    if (last && last.title === c.part) {
      parts[parts.length - 1] = { ...last, chapters: [...last.chapters, c] };
    } else {
      parts.push({ title: c.part, chapters: [c] });
    }
  }
  return parts;
}

/**
 * Whether a chapter answers a search by its title or its part's.
 *
 * @param chapter the chapter
 * @param query what the visitor typed
 * @returns whether it does
 */
export function matchesChapter(chapter: DtoBookChapterSummary, query: string): boolean {
  return matchesSearch(`${chapter.part ?? ''} ${chapter.title}`, query);
}

/** Which duas are shown (the author, 2026-11-20): all, those from the Quran, or those from the Sunnah. */
export type ItemOrigin = 'all' | 'quran' | 'sunnah';

/**
 * Where a dua comes from: the book's duas from the Quran are the ones written between ﴿ ﴾.
 *
 * @param item the dua
 * @returns its origin
 */
export function originOf(item: DtoBookItem): Exclude<ItemOrigin, 'all'> {
  return item.body.quran.length > 0 ? 'quran' : 'sunnah';
}

/** The start of words to be said: «, or ﴿ with at most the isti'adhah, the basmala or «اللهم» before it. */
const SAID = /^(?:«|[^:⟦]{0,80}﴿)/;

/**
 * Whether an item is words to be said — a dua, an ayah to recite, a dhikr with a count, a hadith — and not a point or a
 * paragraph of explanation.
 *
 * @param item the item
 * @returns whether it gets a card with its tools
 */
export function isSaid(item: DtoBookItem): boolean {
  return !item.heading && (item.repeatCount !== null || SAID.test(item.body.text));
}

/**
 * The items shown for a filter and a search. While either is on, only the numbered duas are kept.
 *
 * @param items the chapter's items
 * @param origin the filter
 * @param query what the visitor typed
 * @returns the items, in order
 */
export function shownItems(items: readonly DtoBookItem[], origin: ItemOrigin, query: string): readonly DtoBookItem[] {
  if (origin === 'all' && !query.trim()) {
    return items;
  }
  return items.filter(
    (i) =>
      i.number !== null &&
      (origin === 'all' || originOf(i) === origin) &&
      matchesSearch(bookPlainText(i.body) + ' ' + i.number, query),
  );
}

/**
 * The Names of Allah that match a search, by a word without its tashkeel or by the number.
 *
 * @param names the Names, in the book's order
 * @param query what the visitor typed
 * @returns those shown
 */
export function shownNames(names: readonly DtoNameOfAllah[], query: string): readonly DtoNameOfAllah[] {
  return names.filter((n) => matchesSearch(`${n.name} ${n.number}`, query));
}
