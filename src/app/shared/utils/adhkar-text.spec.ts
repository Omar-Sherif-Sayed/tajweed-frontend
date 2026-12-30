import { DtoAdhkarText } from '@shared/schema/response/adhkar';
import { HIDDEN_PASSAGE, adhkarPlainText, adhkarSegments } from './adhkar-text';

/** A text like the book's «فضل الذكر»: words, two passages and their footnote marks (placeholder words). */
const BODY: DtoAdhkarText = {
  text: 'قال:﴿book letters one﴾⟦7:1⟧، ﴿book letters two﴾⟦7:2⟧ end',
  footnotes: [
    { mark: '7:1', text: 'note one' },
    { mark: '7:2', text: 'note two' },
  ],
  quran: [
    { occurrence: 1, surah: 2, surahName: 'البقرة', ayahFrom: 152, ayahTo: 152, ayahs: [{ number: 152, text: 'tanzil one', fromStart: true, toEnd: true }] },
    { occurrence: 2, surah: 33, surahName: 'الأحزاب', ayahFrom: 41, ayahTo: 41, ayahs: [{ number: 41, text: 'tanzil two', fromStart: true, toEnd: true }] },
  ],
};

/** The book's text is shown as printed, its Quran from Tanzil, its marks as numbers. */
describe('adhkarSegments', () => {
  it('puts the n-th passage in place of the n-th ﴿ ﴾ and numbers the marks', () => {
    const s = adhkarSegments(BODY);
    expect(s.map((x) => x.kind)).toEqual(['text', 'quran', 'mark', 'text', 'quran', 'mark', 'text']);
    expect(s[1]).toEqual({ kind: 'quran', passage: BODY.quran[0] });
    expect(s[5]).toEqual({ kind: 'mark', index: 2 });
    expect(s[0]).toEqual({ kind: 'text', text: 'قال:' });
    expect(s[6]).toEqual({ kind: 'text', text: ' end' });
  });

  it('never shows the book letters inside ﴿ ﴾', () => {
    expect(adhkarPlainText(BODY)).toBe('قال:﴿tanzil one﴾، ﴿tanzil two﴾ end');
  });

  it('sets a passage that is not shown apart from the words, and keeps its place in a copied text', () => {
    const body = { text: `one ${HIDDEN_PASSAGE} two`, footnotes: [], quran: [] };
    expect(adhkarSegments(body)).toEqual([{ kind: 'text', text: 'one ' }, { kind: 'hidden' }, { kind: 'text', text: ' two' }]);
    expect(adhkarPlainText(body)).toBe(body.text);
  });

  it('keeps a text without marks or passages whole', () => {
    expect(adhkarSegments({ text: 'سبحان الله', footnotes: [], quran: [] })).toEqual([{ kind: 'text', text: 'سبحان الله' }]);
  });
});
