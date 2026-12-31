import type { DtoTafsir } from '@shared/schema/response/tafsir';

/**
 * The authors' names in Arabic, by the tafsir's id at the Quran Foundation. Its API sends them in Latin letters only
 * («Waseet» for al-Wasit), so a reader of the Arabic page would not know whose book he reads.
 */
const AUTHORS: Readonly<Record<number, string>> = {
  14: 'ابن كثير',
  15: 'ابن جرير الطبري',
  16: 'نخبة من العلماء، مجمع الملك فهد لطباعة المصحف الشريف',
  90: 'أبو عبد الله القرطبي',
  91: 'عبد الرحمن بن ناصر السعدي',
  93: 'محمد سيد طنطاوي',
  94: 'الحسين بن مسعود البغوي',
};

/**
 * Who wrote a tafsir.
 *
 * @param tafsir the tafsir
 * @returns his name in Arabic, or as the source sends it for a tafsir not in the list
 */
export function tafsirAuthor(tafsir: Pick<DtoTafsir, 'id' | 'authorAr'>): string {
  return AUTHORS[tafsir.id] ?? tafsir.authorAr;
}
