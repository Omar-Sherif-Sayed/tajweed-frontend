/**
 * The virtues (F29): HadeethEnc's own categories of virtues, in the order the screen lists them — the hadiths under
 * each are HadeethEnc's selection, never ours (ids read on hadeethenc.com/api/v1/categories/list on 2026-11-29).
 * Quran: 272 «فضائل القرآن الكريم», 40 «فضائل السور والآيات», 39 «فضل العناية بالقرآن»; prayer: 441 «فضل الوضوء», 457
 * «فضل الصلاة», 469 «فضل صلاة الجماعة وأحكامها», 477 «فضل يوم الجمعة», 482 «فضل صلاة التطوع»; 513 «فضل الصيام», 501 «فضل
 * الزكاة», 532 «فضل الحج والعمرة»; 278 «فضائل الذكر», 279 «فضل الدعاء», 271 «فضائل التوحيد», 270 «فضل العلم»; 277 «فضائل
 * الأعمال الصالحة», 280 «فضائل أعمال القلوب», 281 «فضائل أعمال الجوارح», 273 «فضائل بر الوالدين», 274 «فضائل صلة الأرحام».
 */
export const VIRTUE_CATEGORIES: readonly number[] = [
  272, 40, 39, 441, 457, 469, 477, 482, 513, 501, 532, 278, 279, 271, 270, 277, 280, 281, 273, 274,
];

/**
 * Whether HadeethEnc's Arabic grade says the hadith is authentic — sahih or hasan (AGENTS.md F29: weak and fabricated
 * narrations are left out). A grade that names weakness or fabrication anywhere is not authentic, and so is a missing one.
 *
 * @param grade the grade in Arabic, as HadeethEnc states it
 * @returns `true` for sahih or hasan
 */
export function isAuthentic(grade: string | null | undefined): boolean {
  if (!grade) {
    return false;
  }
  if (/ضعيف|موضوع|منكر|باطل|لا يصح|لا أصل/.test(grade)) {
    return false;
  }
  return /صحيح|حسن/.test(grade);
}
