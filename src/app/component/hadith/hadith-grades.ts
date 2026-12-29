import { DtoCollectionHadithText, DtoHadithGrade } from '@shared/schema/response/hadith';
import { searchKey } from '@shared/utils/search-key';

/** A grade as shown. */
export interface ShownGrade extends DtoHadithGrade {
  /** The language it is written in. */
  readonly lang: 'ar' | 'en';
}

/** The Arabic terms sunnah.com writes in Latin letters beside the English text, in their own letters. */
const TERMS: Readonly<Record<string, string>> = {
  sahih: 'صحيح',
  hasan: 'حسن',
  'hasan sahih': 'حسن صحيح',
  daif: 'ضعيف',
  maudu: 'موضوع',
};

/**
 * The grades that sunnah.com gives a hadith only beside its English text, for an interface that shows the Arabic alone:
 * a hadith is never shown without the grade its source states (AGENTS.md §6). A grade that is one of the Arabic terms in
 * Latin letters («Da'if») is written in Arabic letters; a longer one is shown as received.
 *
 * @param texts - every text of the hadith
 * @returns the grades; none when the Arabic text has its own
 */
export function gradesBesideEnglish(texts: readonly DtoCollectionHadithText[]): readonly ShownGrade[] {
  if (texts.some((t) => t.language === 'ar' && t.grades.length)) {
    return [];
  }
  return texts
    .filter((t) => t.language !== 'ar')
    .flatMap((t) => t.grades)
    .map((g) => {
      const term = TERMS[searchKey(g.grade.replace(/['’‘`´ʿʾʼʻ]/g, ''))];
      return { gradedBy: g.gradedBy, grade: term ?? g.grade, lang: term ? 'ar' : 'en' };
    });
}

/** The words of a grade that is weak or worse, in Arabic and in Latin letters. */
const WEAK = /ضعيف|موضوع|منكر|شاذ|باطل|\b(?:da\W?if|maudu|mawdu|munkar|shadh?dh|batil|weak|fabricated)\b/i;

/** The words of a grade that is accepted. */
const ACCEPTED = /صحيح|حسن|\b(?:sahih|hasan)\b/i;

/**
 * Whether the source of a hadith grades it weak or worse. A hadith whose book gives no grade is not one of them.
 *
 * @param texts - every text of the hadith
 * @returns whether it has a weak grade and no accepted one
 */
export function gradedWeak(texts: readonly DtoCollectionHadithText[]): boolean {
  const grades = texts.flatMap((t) => t.grades).map((g) => g.grade);
  return grades.some((g) => WEAK.test(g)) && !grades.some((g) => ACCEPTED.test(g));
}
