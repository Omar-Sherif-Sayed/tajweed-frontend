import { BOOK_SECTIONS, listOf, matchesChapter } from './book-items';
import { DtoBook, BookCode } from '@shared/schema/response/book';
import { PlacedBook } from '@shared/service/book-place.service';
import { matchesSearch } from '@shared/utils/search-key';

/** A shelf of the library: the books of one subject, by the years their authors died in. */
export interface Shelf {
  /** The text key of its subject. */
  readonly title: string;
  /** Its books by their name in the library's address (`?list=`). */
  readonly books: Readonly<Record<string, BookCode>>;
}

/** The shelves of the books read chapter by chapter, in the order they are shown, after those of the tafsirs and of the hadith. */
export const SHELVES: readonly Shelf[] = [
  { title: 'nav.virtues', books: { nasai: 'FADAIL_NASAI', tibyan: 'TIBYAN_NAWAWI', ibnkathir: 'FADAIL_QURAN' } },
  { title: 'topics.name.revelation', books: { wahidi: 'ASBAB_WAHIDI', lubab: 'LUBAB_SUYUTI' } },
  { title: 'books.explanations', books: { jami: 'JAMI_ULUM' } },
  { title: 'topics.group.faith', books: { itiqad: 'ITIQAD_BAYHAQI', shuab: 'SHUAB_IMAN' } },
  { title: 'topics.group.heart', books: { kabair: 'KABAIR_DHAHABI', madarij: 'MADARIJ_SALIKIN' } },
  { title: 'feature.f39', books: { zajjaj: 'ASMA_ZAJJAJ', khattabi: 'ASMA_KHATTABI', asma: 'ASMA_SHARH' } },
  { title: 'feature.f12', books: { yawm: 'YAWM_NASAI', sunni: 'YAWM_SUNNI', nawawi: 'ADHKAR_NAWAWI', kalim: 'KALIM_TAYYIB', wabil: 'WABIL_SAYYIB' } },
  { title: 'feature.f23', books: { tabarani: 'DUA_TABARANI', bayhaqi: 'DAWAT_KABIR', dua: 'DUA_KITAB_SUNNAH' } },
  { title: 'feature.f38', books: { tibb: 'TIBB_NABAWI', ruqyah: 'RUQYAH_KITAB_SUNNAH' } },
  { title: 'topics.group.hereafter', books: { bath: 'BATH_NUSHUR', tadhkira: 'TADHKIRA', hadi: 'HADI_ARWAH', takhwif: 'TAKHWIF_NAR', ahwal: 'AHWAL_QUBUR' } },
  { title: 'sections.group.lives', books: { hisham: 'SIRA_IBN_HISHAM', shamail: 'SHAMAIL_TIRMIDHI', zad: 'ZAD_MAAD', qisas: 'QISAS_ANBIYA', isaba: 'ISABA_IBN_HAJAR', khulafa: 'TARIKH_KHULAFA' } },
  {
    title: 'books.biographies',
    books: {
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
    },
  },
  {
    title: 'books.sciences',
    books: {
      jabr: 'JABR_KHWARIZMI',
      manazir: 'MANAZIR_HAYTHAM',
      nuzhat: 'NUZHAT_IDRISI',
      buldan: 'BULDAN_YAQUT',
      tashrih: 'TASHRIH_NAFIS',
    },
  },
];

/** The shelf that the commentaries on the collections of hadith stand on: they are read under the hadiths. */
export const COMMENTARY_SHELF = 'books.explanations';

/** The shelf that «حصن المسلم» stands on: it is read dhikr by dhikr in its own section. */
export const HISN_SHELF = 'feature.f12';

/**
 * The book the library's address asks for.
 *
 * @param list its name in the address (`?list=`)
 * @returns its code, or `null` when the library has none of that name
 */
export function libraryBook(list: string | undefined): BookCode | null {
  const shelf = SHELVES.find((s) => list !== undefined && Object.hasOwn(s.books, list));
  return shelf ? shelf.books[list!] : null;
}

/** What answers a search in a book. */
export interface BookAnswer {
  /** The chapters whose title answers it. */
  readonly chapters: number;
  /** The texts that answer it. */
  readonly texts: number;
}

/**
 * What a book has for a search.
 *
 * @param book the book
 * @param query what the visitor typed
 * @param texts the texts found in it, or `null` before they are known
 * @returns the numbers, or `null` when neither the book, nor a chapter, nor a text answers
 */
export function bookAnswer(book: DtoBook, query: string, texts: number | null): BookAnswer | null {
  const chapters = book.chapters.filter((c) => matchesChapter(c, query)).length;
  const named = matchesSearch(`${book.source.title} ${book.source.author}`, query);
  return named || chapters || texts ? { chapters, texts: texts ?? 0 } : null;
}

/** An address inside the site. */
export interface PlaceLink {
  /** Its path under the language. */
  readonly path: readonly (string | number)[];
  /** Its query. */
  readonly query: Readonly<Record<string, string | number | null>>;
}

/**
 * The address of the place the visitor stopped at.
 *
 * @param place the place with its book
 * @returns the address: of the book's chapter at its text, or of a book of a hadith collection
 */
export function placeLink(place: PlacedBook): PlaceLink {
  const section = Object.hasOwn(BOOK_SECTIONS, place.book) ? BOOK_SECTIONS[place.book as BookCode] : null;
  return section
    ? { path: [section.path, place.chapter], query: { list: listOf(place.book), at: place.item } }
    : { path: ['hadith', 'collections', place.book, place.chapter], query: {} };
}
