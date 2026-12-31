import { fileAge } from './file-age';

describe('fileAge', () => {
  it('keeps for a year only what has its version in its name', () => {
    for (const file of ['/app/browser/main-VMGQ5N6W.js', 'styles-GE2ZDPHV.css', 'media/amiri-ABCD1234.woff2']) {
      expect(fileAge(file)).toBe('public, max-age=31536000, immutable');
    }
    for (const file of ['paintings/anhar-day-1536.webp', 'figures/jabr/p10.png', 'favicon.ico', 'font-ur.css', 'qf-fonts/p1.woff2']) {
      expect(fileAge(file)).toBe('public, max-age=86400');
    }
  });
});
