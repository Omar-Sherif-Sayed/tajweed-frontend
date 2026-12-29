import { gradedWeak } from '@component/hadith/hadith-grades';
import { DtoCollectionHadithText } from '@shared/schema/response/hadith';
import { hadithLength, topicOfDay } from './topic-texts';

/**
 * A made-up text with grades.
 *
 * @param grades the grades
 * @returns the text
 */
function graded(...grades: string[]): DtoCollectionHadithText[] {
  return [{ language: 'ar', chapterNumber: null, chapterTitle: null, body: 'TEST', urn: null, grades: grades.map((grade) => ({ gradedBy: null, grade })) }];
}

describe('topic texts', () => {
  it('knows a weak grade however it is written, and never takes a missing or an accepted grade for one', () => {
    for (const weak of ["Da'if", 'Da’if', 'Daif', 'Maudu’', 'Munkar', 'ضعيف', 'ضعيف جدا', 'موضوع']) {
      expect(gradedWeak(graded(weak)), weak).toBe(true);
    }
    for (const accepted of ['Sahih', 'Hasan', 'صحيح', 'حسن صحيح', "Sahih. [Abu 'Eisa said:] This Hadith is Hasan Sahih."]) {
      expect(gradedWeak(graded(accepted)), accepted).toBe(false);
    }
    expect(gradedWeak(graded())).toBe(false);
    expect(gradedWeak(graded('Sahih', "Da'if"))).toBe(false);
  });

  it('gives each day its subject, in turn', () => {
    const day = 86_400_000;
    expect([0, 1, 2, 3].map((n) => topicOfDay(['a', 'b', 'c'], n * day + 5))).toEqual(['a', 'b', 'c', 'a']);
    expect(topicOfDay([], day)).toBeUndefined();
  });

  it('measures the Arabic words of a hadith without its markup', () => {
    expect(hadithLength({ number: '1', chapterKey: null, sourceUrl: '', texts: [{ ...graded()[0], body: '<p>abcd</p>' }] })).toBe(4);
  });
});
