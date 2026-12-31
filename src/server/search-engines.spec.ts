import { robots, sitemap } from './search-engines';

describe('what search engines are told', () => {
  it('names the map of the site, and keeps them out of the searches', () => {
    expect(robots('https://example.org')).toContain('Sitemap: https://example.org/sitemap.xml');
    expect(robots('https://example.org')).toContain('Disallow: /*?q=');
  });

  it('lists the sections and the surahs in the 22 languages, each once, without the personal pages', () => {
    const pages = [...sitemap('https://example.org').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    expect(new Set(pages).size).toBe(pages.length);
    expect(pages.length % 22).toBe(0);
    expect(pages).toContain('https://example.org/ar/quran/114');
    expect(pages).toContain('https://example.org/ur/lives/prophets');
    expect(pages).toContain('https://example.org/en/');
    expect(pages.some((p) => /settings|notes|tracker|khatma/.test(p))).toBe(false);
  });
});
