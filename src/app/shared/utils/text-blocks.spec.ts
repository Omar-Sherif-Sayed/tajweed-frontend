import { textBlockPieces, textBlocks } from './text-blocks';

/** A sentence of 100 letters, written for this test. */
const LONG = 'كلمة '.repeat(20).trim();

/**
 * The paragraphs' texts.
 *
 * @param text the text
 * @returns each paragraph
 */
const shown = (text: string): string[] => textBlocks(text).map((b) => text.slice(b.start, b.end));

describe('textBlocks', () => {
  it('starts a new line after a long sentence and at the text’s own line ends, and leaves no letter out', () => {
    const text = `${LONG}. ${LONG}؟ آخر.\nسطر`;
    expect(shown(text)).toEqual([`${LONG}.`, `${LONG}؟`, 'آخر.', 'سطر']);
    expect(shown(text).join('').replace(/\s/g, '')).toBe(text.replace(/\s/g, ''));
  });

  it('keeps short sentences together, and never cuts at the dots of a verse or inside brackets', () => {
    expect(shown('قصيرة. قصيرة. قصيرة.')).toHaveLength(1);
    expect(shown(`${LONG} ... عجز البيت`)).toHaveLength(1);
    expect(shown(`${LONG} … عجز البيت`)).toHaveLength(1);
    expect(shown(`${LONG}. ... عجز البيت`)).toHaveLength(1);
    expect(shown(`{${LONG}. ${LONG}} بعدها`)).toHaveLength(1);
  });

  it('does not count the vowel signs as letters', () => {
    expect(shown(`${'كَ'.repeat(60)}. بعدها`)).toHaveLength(1);
  });

  it('tints the search in the paragraph it is in', () => {
    const text = `${LONG}. هنا الكلمة`;
    const start = text.indexOf('الكلمة');
    const pieces = textBlockPieces(text, [{ start, end: text.length }]);
    expect(pieces[0]).toEqual([{ text: `${LONG}.`, found: false }]);
    expect(pieces[1].filter((p) => p.found).map((p) => p.text)).toEqual(['الكلمة']);
  });
});
