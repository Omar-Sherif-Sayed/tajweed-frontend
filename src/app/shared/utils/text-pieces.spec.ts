import { textPieces } from './text-pieces';

describe('textPieces', () => {
  const text = 'نص تجريبي عن الْكِتَابِ.';

  it('cuts at the places found and loses nothing', () => {
    const start = text.indexOf('الْ');
    const pieces = textPieces(text, [{ start, end: text.length - 1 }]);
    expect(pieces.map((p) => p.found)).toEqual([false, true, false]);
    expect(pieces.map((p) => p.text).join('')).toBe(text);
  });

  it('gives the whole text when nothing was found, and skips places outside it', () => {
    expect(textPieces(text, [])).toEqual([{ text, found: false }]);
    expect(textPieces(text, [{ start: 0, end: 999 }, { start: 3, end: 3 }])).toEqual([{ text, found: false }]);
    expect(textPieces('', [])).toEqual([]);
  });
});
