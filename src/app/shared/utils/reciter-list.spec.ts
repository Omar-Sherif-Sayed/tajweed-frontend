import { DtoReciter, DtoRecitationSummary } from '@shared/schema/response/reciter';
import { ayahRecitations, sortReciters } from './reciter-list';

/**
 * A recitation for the tests: murattal in Hafs, whole, with timings, unless said otherwise.
 *
 * @param id - its id
 * @param more - what differs
 * @returns the summary
 */
function recitation(id: number, more: Partial<DtoRecitationSummary> = {}): DtoRecitationSummary {
  return {
    id, reciterId: 1, nameAr: 'حفص عن عاصم', nameEn: 'Hafs', style: 'MURATTAL',
    riwayah: { id: 1, nameAr: 'حفص عن عاصم', nameEn: 'Hafs', rawiAr: 'حفص', qariAr: 'عاصم', matchesDisplayedText: true },
    provider: 'MP3QURAN', listeningOnly: false, surahCount: 114, complete: true, hasTimings: true, ...more,
  };
}

/**
 * A reciter for the tests.
 *
 * @param id - his id
 * @param nameAr - his Arabic name
 * @param nameEn - his English name
 * @param recitations - his recitations
 * @returns the reciter
 */
function reciter(id: number, nameAr: string, nameEn: string, recitations: DtoRecitationSummary[] = []): DtoReciter {
  return { id, nameAr, nameEn, recitations };
}

describe('reciter list', () => {
  const list = [
    reciter(1, 'ياسر الدوسري', 'Yasser Al-Dosari'),
    reciter(2, 'عبدالمجيد الأركاني', 'Abdulmajeed Al-Arkani'),
    reciter(3, 'إبراهيم الأخضر', 'Ibrahim Al-Akdar'),
    reciter(4, 'عبد المجيب بنكيران', 'Abdelmoujib Benkirane'),
    reciter(5, 'أحمد نعينع', 'Ahmad Nauina'),
    reciter(6, 'عبدالله بصفر', 'Abdullah Basfer'),
  ];

  it('puts the reciters in the alphabetical order of the names shown, whatever the alef and the spaces', () => {
    expect(sortReciters(list, 'ar').map((r) => r.id)).toEqual([3, 5, 6, 4, 2, 1]);
    expect(sortReciters(list, 'ps').map((r) => r.id)).toEqual([3, 5, 6, 4, 2, 1]);
    expect(sortReciters(list, 'en').map((r) => r.id)).toEqual([4, 6, 2, 5, 3, 1]);
    expect(list[0].id).toBe(1);
  });

  it('offers for an ayah the whole recitations in Hafs that can play it, and the one chosen in any case', () => {
    const reciters = [
      reciter(1, 'ياسر', 'Yasser', [recitation(10), recitation(11, { hasTimings: false }), recitation(12, { style: null, hasTimings: false, provider: 'EVERYAYAH' })]),
      reciter(2, 'أحمد', 'Ahmad', [recitation(20, { listeningOnly: true }), recitation(21, { complete: false }), recitation(22, { style: 'MUALLIM' }), recitation(23, { style: 'MUALLIM', provider: 'EVERYAYAH' })]),
    ];
    const style = (s: string): string => s.toLowerCase();
    expect(ayahRecitations(reciters, 'ar', style)).toEqual([
      { value: 22, label: 'أحمد · muallim' },
      { value: 23, label: 'أحمد · muallim · perayah' },
      { value: 10, label: 'ياسر · murattal' },
      { value: 12, label: 'ياسر · حفص عن عاصم' },
    ]);
    const withChosen = ayahRecitations(reciters, 'en', style, 20);
    expect(withChosen.map((o) => o.value)).toEqual([20, 22, 23, 10, 12]);
    // Not Hafs: its riwayah is said.
    expect(withChosen[0].label).toBe('Ahmad · murattal · Hafs');
  });
});
