import { Asked, sharedPage } from './page-request';

describe('sharedPage', () => {
  const ask = (url: string, more: Partial<Asked> = {}) => sharedPage({ method: 'GET', site: 'https://example.org', url, ...more });

  it('is one page for every visitor, whatever they carry', () => {
    const one = ask('/ar/quran/2', { languages: 'fr', visitor: '203.0.113.7' })!;
    const other = ask('/ar/quran/2', { languages: 'de', visitor: '198.51.100.9', cookie: 'x=secret; tajweed_prefs=en.suhuf.0' })!;
    expect(one.name.split(' ')[0]).toBe('https://example.org/ar/quran/2');
    expect(one.name).not.toContain('203.0.113.7');
    expect(other.name).not.toContain('secret');
    expect(other.request.headers.get('cookie')).toBe('tajweed_prefs=ar.suhuf.0');
    expect(other.request.headers.get('accept-language')).toBe('ar');
    expect([...other.request.headers.keys()].sort()).toEqual(['accept-language', 'cookie', 'x-forwarded-for']);
    // The backend's limit is each visitor's own, so their address goes with the question.
    expect(one.request.headers.get('x-forwarded-for')).toBe('203.0.113.7');
    expect(ask('/ar/quran/2')!.name).toBe(one.name);
  });

  it('is another page for another address, design or night', () => {
    const names = [
      ask('/ar/quran/2'),
      ask('/en/quran/2'),
      ask('/ar/quran/2', { cookie: 'tajweed_prefs=ar.suhuf.1' }),
      ask('/ar/quran/2', { site: 'http://example.org' }),
      ask('/ar/adhkar/1'),
      ask('/ar/adhkar/1?list=nawawi'),
    ].map((p) => p!.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('follows the browser’s language at the first launch only', () => {
    expect(ask('/', { languages: 'fr-FR,fr;q=0.9' })!.request.headers.get('accept-language')).toBe('fr');
    expect(ask('/', { languages: 'fr' })!.name).not.toBe(ask('/', { languages: 'tr' })!.name);
    expect(ask('/', { languages: 'fr-CA' })!.name).toBe(ask('/', { languages: 'fr;q=0.4' })!.name);
  });

  it('is nothing for a visitor’s own words, another method or an unknown address', () => {
    for (const url of ['/ar/hadith?q=x', '/ar/adhkar/1?list=nawawi&at=3', '/ar/search?q=', '/ar?list=%D8%A7', '/xx/quran', '/qf-fonts/none', '//ar/quran', '*', '/%']) {
      expect(ask(url), url).toBeNull();
    }
    expect(ask('/ar', { method: 'HEAD' })).toBeNull();
    for (const site of ['http://', 'http://name@example.org', 'http://example.org/ar']) {
      expect(ask('/ar', { site }), site).toBeNull();
    }
  });
});
