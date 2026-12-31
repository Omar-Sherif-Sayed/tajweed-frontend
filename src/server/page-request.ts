import { LANGUAGES, parseAcceptLanguage, suggestLanguage } from '../app/shared/constants/languages';
import { DEFAULT_PREFERENCES, preferencesCookie, readPreferences } from '../app/shared/service/preferences';

/** What the server reads of a visitor's question. */
export interface Asked {
  /** `GET`, `HEAD` … */
  readonly method: string;
  /** The site as the visitor wrote it, `https://example.org`. */
  readonly site: string;
  /** The path and the question, `/ar/adhkar/1?list=nawawi`. */
  readonly url: string;
  /** The `Cookie` header. */
  readonly cookie?: string;
  /** The `Accept-Language` header. */
  readonly languages?: string;
  /** The visitor's address, as the reverse proxy gave it. */
  readonly visitor?: string;
}

/** A page that may be kept ready. */
export interface SharedPage {
  /** Everything the page depends on. */
  readonly name: string;
  /** The question that makes it, with nothing of the visitor but their address, for the backend's limit of each visitor. */
  readonly request: Request;
}

/** The only question of an address that names a page, and not a visitor's words: the book chosen. */
const BOOK_CHOSEN = /^\?list=[a-z0-9-]{1,40}$/;

/** A site's address as a browser writes it; anything stranger is left to Angular, which refuses a site that is not ours. */
const SITE = /^https?:\/\/[\w.:-]+$/;

/**
 * The page a visitor asks for, when it is the same for every visitor. A page depends on its address, the design, day or
 * night, and for the first launch (`/`) on the language of the browser; the question made here holds these and no more, so
 * that nothing else can find its way into a page that others will see.
 *
 * It is not tied to the visitor either: when they leave before the page is made, the others still get it.
 *
 * @param asked the visitor's question
 * @returns the page, or `null` when it is made for this visitor alone: words searched for, an address outside the languages
 */
export function sharedPage(asked: Asked): SharedPage | null {
  if (asked.method !== 'GET' || !SITE.test(asked.site) || !asked.url.startsWith('/') || !URL.canParse(asked.site + asked.url)) {
    return null;
  }
  const url = new URL(asked.site + asked.url);
  const first = url.pathname.split('/')[1];
  if ((url.pathname !== '/' && !LANGUAGES.some((l) => l.code === first)) || (url.search !== '' && !BOOK_CHOSEN.test(url.search))) {
    return null;
  }
  const lang = first || suggestLanguage(parseAcceptLanguage(asked.languages)).code;
  const looks = preferencesCookie({ ...(readPreferences(asked.cookie) ?? DEFAULT_PREFERENCES), lang }).split(';')[0];
  const headers = new Headers({ 'accept-language': lang, cookie: looks });
  if (asked.visitor) {
    headers.set('x-forwarded-for', asked.visitor);
  }
  return { name: `${url.href} ${looks}`, request: new Request(url, { headers }) };
}
