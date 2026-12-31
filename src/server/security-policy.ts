/** A script written inside a page, with no address of its own. */
const INLINE_SCRIPT = /<script(?![^>]*\ssrc=)(?![^>]*type="application\/json")[^>]*>([\s\S]*?)<\/script>/g;

/** The one inline script Angular writes anew for each page: the events the page waits for, names and nothing else. */
const EVENTS_SCRIPT = /^window\.__jsaction_bootstrap\(document\.body,"[\w-]+",\[(?:"[\w:-]+",?)*\],\[(?:"[\w:-]+",?)*\]\);$/;

/**
 * The scripts written inside a page.
 *
 * @param html the page
 * @returns their texts
 */
export function inlineScripts(html: string): string[] {
  return [...html.matchAll(INLINE_SCRIPT)].map((m) => m[1]);
}

/**
 * The Content-Security-Policy of a page: what the browser may run and load there. Scripts come from our own files only. The
 * few written inside the page are allowed one by one, by their hash, and only when they are the ones of our own build or
 * Angular's list of events: a script that found its way into a text is not among them, so the browser refuses it. Sound may
 * come from any secure address, as the reciters and the radio stations are on many.
 *
 * @param html the page
 * @param known the inline scripts of our own build
 * @param api the backend's address
 * @returns the header's value
 */
export async function securityPolicy(html: string, known: ReadonlySet<string>, api: string): Promise<string> {
  const ours = new Set(inlineScripts(html).filter((s) => known.has(s) || EVENTS_SCRIPT.test(s)));
  const hashes = await Promise.all([...ours].map(hash));
  return [
    "default-src 'self'",
    ["script-src 'self'", ...hashes].join(' '),
    // Angular writes the components' styles into the page.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    `connect-src 'self' ${new URL(api).origin}`,
    "media-src 'self' https:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}

/**
 * A script's hash as the policy writes it.
 *
 * @param script the script
 * @returns its SHA-256
 */
async function hash(script: string): Promise<string> {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(script)));
  return `'sha256-${btoa(String.fromCharCode(...digest))}'`;
}
