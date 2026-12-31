import { LANGUAGES } from '../app/shared/constants/languages';
import { PAGE_SECTIONS } from '../app/shared/constants/page-sections';

/** The pages that hold what the visitor wrote or chose on their own device: nothing in them for a search engine. */
const PERSONAL = ['settings', 'notes', 'tracker', 'khatma'];

/** How many surahs there are. */
const SURAHS = 114;

/**
 * What search engines are told (`/robots.txt`): every page may be read, except the answers of a search, which are without end
 * and each of which the server would have to look for.
 *
 * @param site the site's address, without a slash at its end
 * @returns the file
 */
export function robots(site: string): string {
  return ['User-agent: *', 'Disallow: /*?q=', 'Disallow: /*&q=', '', `Sitemap: ${site}/sitemap.xml`, ''].join('\n');
}

/**
 * The pages a search engine should know (`/sitemap.xml`): the home page, every section and the 114 surahs, in the 22
 * languages. It finds the chapters of the books by the links in these pages.
 *
 * @param site the site's address, without a slash at its end
 * @returns the file
 */
export function sitemap(site: string): string {
  const paths = [
    '',
    ...PAGE_SECTIONS.map((s) => s.path).filter((p) => !PERSONAL.includes(p)).sort(),
    ...Array.from({ length: SURAHS }, (_, i) => `quran/${i + 1}`),
  ];
  const pages = LANGUAGES.flatMap((l) => paths.map((p) => `<url><loc>${site}/${l.code}/${p}</loc></url>`));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.join('\n')}\n</urlset>\n`;
}
