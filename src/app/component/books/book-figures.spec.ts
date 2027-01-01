import { figureOf, mapOf } from './book-figures';

describe('book figures', () => {
  it('gives a text its figure by its book, chapter and place, and no other text', () => {
    expect(figureOf('JABR_KHWARIZMI', 2, 19)?.src).toBe('figures/jabr/p10.png');
    expect(figureOf('JABR_KHWARIZMI', 2, 18)).toBeNull();
    expect(figureOf('TIBB_NABAWI', 2, 19)).toBeNull();
  });

  it('gives a part of «نزهة المشتاق» the map of its own climate and part, and no map where none is known', () => {
    expect(mapOf('NUZHAT_IDRISI', 1)?.src).toBe('figures/nuzhat/world.webp');
    expect(mapOf('NUZHAT_IDRISI', 9)?.src).toBe('figures/nuzhat/1-8.webp');
    expect(mapOf('NUZHAT_IDRISI', 31)?.src).toBe('figures/nuzhat/3-10.webp');
    expect(mapOf('NUZHAT_IDRISI', 32)).toBeNull();
    expect(mapOf('JABR_KHWARIZMI', 1)).toBeNull();
  });
});
