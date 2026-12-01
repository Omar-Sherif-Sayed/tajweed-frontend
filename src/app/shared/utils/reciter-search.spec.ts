import { DtoReciter, DtoRecitationSummary, DtoRiwayah } from '@shared/schema/response/reciter';
import { filterReciters } from './reciter-search';

const HAFS: DtoRiwayah = {
  id: 1, nameAr: 'حفص عن عاصم', nameEn: "Rewayat Hafs A'n Assem", rawiAr: 'حفص', qariAr: 'عاصم', matchesDisplayedText: true,
};
const WARSH: DtoRiwayah = {
  id: 2, nameAr: 'ورش عن نافع', nameEn: "Rewayat Warsh A'n Nafi'", rawiAr: 'ورش', qariAr: 'نافع', matchesDisplayedText: false,
};

/**
 * A recitation for the tests.
 *
 * @param id - its id
 * @param style - its style
 * @param riwayah - its riwayah
 * @returns the summary
 */
function recitation(id: number, style: DtoRecitationSummary['style'], riwayah: DtoRiwayah): DtoRecitationSummary {
  return {
    id, reciterId: 1, nameAr: `${riwayah.nameAr} - تلاوة`, nameEn: riwayah.nameEn, style, riwayah,
    provider: 'MP3QURAN', listeningOnly: riwayah.id !== 1, surahCount: 114, complete: true, hasTimings: false,
  };
}

const CATALOGUE: DtoReciter[] = [
  { id: 1, nameAr: 'محمود خليل الحصري', nameEn: 'Mahmoud Khalil Al-Hussary', recitations: [
    recitation(1, 'MURATTAL', HAFS), recitation(2, 'MUALLIM', HAFS), recitation(3, 'MURATTAL', WARSH)] },
  { id: 2, nameAr: 'مصطفى إسماعيل', nameEn: 'Mustafa Ismail', recitations: [
    recitation(4, 'MURATTAL', HAFS), recitation(5, 'MUJAWWAD', HAFS)] },
];

const STYLE = (s: string): string => ({ MURATTAL: 'Murattal', MUJAWWAD: 'Mujawwad', MUALLIM: 'Muallim' })[s] ?? s;

/**
 * The ids of the recitations found.
 *
 * @param query - what is typed
 * @returns the ids
 */
function found(query: string): number[] {
  return filterReciters(CATALOGUE, query, STYLE).flatMap((r) => r.recitations.map((x) => x.id));
}

describe('filterReciters', () => {
  it('finds a sheikh by his name in Arabic or English, with every recitation of his', () => {
    expect(found('الحصرى')).toEqual([1, 2, 3]);
    expect(found('mustafa')).toEqual([4, 5]);
    expect(found('مصطفي اسماعيل')).toEqual([4, 5]);
  });

  it('finds a mushaf by its style', () => {
    expect(found('المعلم')).toEqual([2]);
    expect(found('المجود')).toEqual([5]);
    expect(found('murattal')).toEqual([1, 3, 4]);
  });

  it('finds a riwayah, and combines words', () => {
    expect(found('ورش عن نافع')).toEqual([3]);
    expect(found('حفص')).toEqual([1, 2, 4, 5]);
    expect(found('الحصري حفص مرتل')).toEqual([1]);
  });

  it('shows everything for an empty search and nothing for a word no recitation has', () => {
    expect(found('')).toEqual([1, 2, 3, 4, 5]);
    expect(found('قالون')).toEqual([]);
  });
});
