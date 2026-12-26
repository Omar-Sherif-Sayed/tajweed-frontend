import { DtoCollectionHadithText, DtoHadithGrade } from '@shared/schema/response/hadith';
import { gradesBesideEnglish } from './hadith-grades';

/**
 * A text for the test only.
 *
 * @param language its language
 * @param grades its grades
 * @returns the text
 */
function text(language: string, ...grades: DtoHadithGrade[]): DtoCollectionHadithText {
  return { language, grades, body: 'TEST ONLY', chapterNumber: null, chapterTitle: null, urn: null };
}

describe('gradesBesideEnglish', () => {
  it('gives the grades the Arabic text lacks, a plain term in Arabic letters', () => {
    const grades = gradesBesideEnglish([
      text('ar'),
      text('en', { grade: 'Da’if', gradedBy: 'x' }, { grade: 'Ṣaḥīḥ', gradedBy: null }, { grade: 'Hasan because of y]', gradedBy: 'x' }),
    ]);
    expect(grades.map((g) => [g.grade, g.lang])).toEqual([
      ['ضعيف', 'ar'],
      ['صحيح', 'ar'],
      ['Hasan because of y]', 'en'],
    ]);
  });

  it('gives none when the Arabic text has its own', () => {
    expect(gradesBesideEnglish([text('ar', { grade: 'صحيح', gradedBy: null }), text('en', { grade: 'Sahih', gradedBy: null })])).toEqual([]);
  });
});
