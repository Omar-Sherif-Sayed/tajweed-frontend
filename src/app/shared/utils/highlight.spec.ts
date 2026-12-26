import { foundPieces, markFound } from './highlight';

describe('highlight', () => {
  it('tints the words that hold a word typed, and changes no letter', () => {
    const text = 'قَرَأَ الوَلَدُ والكِتَابَ الأخضر';
    const pieces = foundPieces(text, 'كتاب اخضر');
    expect(pieces.map((p) => p.text).join('')).toBe(text);
    expect(pieces.filter((p) => p.found).map((p) => p.text)).toEqual(['والكِتَابَ', 'الأخضر']);
  });

  it('leaves tags and entities alone', () => {
    expect(markFound('<p class="p">a p&nbsp;p</p>', 'p')).toBe(
      '<p class="p">a <mark class="found">p</mark>&nbsp;<mark class="found">p</mark></p>',
    );
    expect(markFound('<b>x</b>', ' ')).toBe('<b>x</b>');
  });

  it('compares as the backend does: apostrophes do not count, a lone letter beside a word is not tinted', () => {
    expect(foundPieces('Sa`d said', "sa'd").filter((p) => p.found).map((p) => p.text)).toEqual(['Sa`d']);
    expect(foundPieces('a green book', 'a book').filter((p) => p.found).map((p) => p.text)).toEqual(['book']);
  });
});
