import { figureOf } from './book-figures';

describe('book figures', () => {
  it('gives a text its figure by its book, chapter and place, and no other text', () => {
    expect(figureOf('JABR_KHWARIZMI', 2, 19)?.src).toBe('figures/jabr/p10.png');
    expect(figureOf('JABR_KHWARIZMI', 2, 18)).toBeNull();
    expect(figureOf('TIBB_NABAWI', 2, 19)).toBeNull();
  });
});
