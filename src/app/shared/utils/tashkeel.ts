/**
 * Showing a text without its tashkeel — a display layer only: the stored text is never changed, and the Quran is never
 * touched (AGENTS.md §6.1, the author 2026-12-09: «في كل شيء ما عدا القرآن الكريم»).
 *
 * What is hidden: the harakat, the tanween, the sukun and the shadda (U+064B – U+0652) and the small alef (U+0670).
 * The hamza on its seat (أ إ ؤ ئ) is a letter and stays. The Quranic signs (U+06D6 – U+06ED) are written only in the
 * Quran, which is never stripped.
 *
 * What is kept with its tashkeel, because a source puts the Quran there:
 * - anything inside ﴿ ﴾, { } or ( ) — the ornate brackets of the mushaf; al-Sa'di's braces; sunnah.com's braces after
 *   its `[quran]` tag; HadeethEnc's and al-Wasit's parentheses. A non-Quran word between brackets keeps its marks too,
 *   which is harmless; a Quran word losing them is what must never happen;
 * - in HTML, everything inside an element whose class names `qpc-hafs` (the Quran Foundation's tafsirs) or that carries
 *   `data-quran`.
 */

/** The marks that are hidden. */
const TASHKEEL = /[ً-ْٰ]/g;

/** Opening brackets of a protected passage. */
const OPEN = new Set(['(', '{']);

/** Closing brackets of a protected passage. */
const CLOSE = new Set([')', '}']);

/** The ornate brackets of the mushaf, in either order (sources do not agree which one opens). */
const ORNATE = new Set(['﴾', '﴿']);

/** A sunnah.com markup tag such as `[quran sura="96" aya_start="1" aya_end="3"]` — markup, never shown. */
const SUNNAH_TAG = /\[\/?quran(?:\s[^\]]*)?\]/g;

/** An HTML tag. */
const HTML_TAG = /<[^>]*>/g;

/** Elements that never close. */
const VOID = new Set(['br', 'hr', 'img', 'wbr', 'input', 'meta', 'link', 'area', 'col', 'source', 'embed', 'param', 'track']);

/**
 * Where the walk through a text stands: how deep inside brackets, and whether inside the ornate brackets.
 */
interface BracketState {
  /** How many ( or { are open. */
  depth: number;
  /** Whether a ﴿ ﴾ passage is open. */
  ornate: boolean;
}

/**
 * Whether a text is written with its tashkeel, so that its lines need more room: a mark in every few letters, not one in a name.
 *
 * @param text the text
 * @returns whether it is
 */
export function isMarked(text: string): boolean {
  return (text.match(TASHKEEL)?.length ?? 0) * 6 > text.length;
}

/**
 * Removes the tashkeel from a piece of text that is known not to be the Quran.
 *
 * @param text - the text
 * @returns the same letters without the marks
 */
export function stripMarks(text: string): string {
  return text.replace(TASHKEEL, '');
}

/**
 * Hides the tashkeel of a text outside its protected passages, carrying the bracket state on, so a passage that
 * starts in one piece of text and ends in another (an HTML text split by a tag) stays protected.
 *
 * @param text - the text
 * @param state - where the walk stands; updated
 * @returns the text for display
 */
function walk(text: string, state: BracketState): string {
  let out = '';
  let run = '';
  const flush = (): void => {
    out += state.depth > 0 || state.ornate ? run : stripMarks(run);
    run = '';
  };
  for (const ch of text) {
    if (OPEN.has(ch) || ORNATE.has(ch) || CLOSE.has(ch)) {
      flush();
      out += ch;
      if (OPEN.has(ch)) {
        state.depth++;
      } else if (CLOSE.has(ch)) {
        state.depth = Math.max(0, state.depth - 1);
      } else {
        state.ornate = !state.ornate;
      }
    } else {
      run += ch;
    }
  }
  flush();
  return out;
}

/**
 * A plain text as it is shown: with its tashkeel, or without it outside the passages that may hold the Quran.
 *
 * @param text - the text as stored
 * @param shown - whether the tashkeel is shown
 * @returns the text for display
 */
export function displayText(text: string, shown: boolean): string {
  return shown ? text : walk(text, { depth: 0, ornate: false });
}

/**
 * An HTML text (a tafsir of the Quran Foundation, a hadith of sunnah.com) as it is shown: sunnah.com's `[quran]` tags
 * taken away (markup, not words), and — when the tashkeel is hidden — the marks removed from the text outside the Quran
 * elements and outside brackets. Tags and attributes are never changed.
 *
 * @param html - the HTML as stored
 * @param shown - whether the tashkeel is shown
 * @returns the HTML for display
 */
export function displayHtml(html: string, shown: boolean): string {
  const clean = html.replace(SUNNAH_TAG, '');
  if (shown) {
    return clean;
  }
  const state: BracketState = { depth: 0, ornate: false };
  const stack: boolean[] = [];
  let quranDepth = 0;
  let out = '';
  let last = 0;
  for (const m of clean.matchAll(HTML_TAG)) {
    const text = clean.slice(last, m.index);
    out += quranDepth > 0 ? text : walk(text, state);
    const tag = m[0];
    const name = /^<\/?\s*([a-zA-Z0-9]+)/.exec(tag)?.[1]?.toLowerCase() ?? '';
    if (tag.startsWith('</')) {
      if (stack.pop()) {
        quranDepth--;
      }
    } else if (name && !VOID.has(name) && !tag.endsWith('/>') && !tag.startsWith('<!')) {
      const quran = /class\s*=\s*["'][^"']*\bqpc-hafs\b/.test(tag) || /\sdata-quran\b/.test(tag);
      stack.push(quran);
      if (quran) {
        quranDepth++;
      }
    }
    out += tag;
    last = m.index + tag.length;
  }
  const rest = clean.slice(last);
  return out + (quranDepth > 0 ? rest : walk(rest, state));
}

/**
 * A text without any markup, for copying or sharing: the HTML's tags and sunnah.com's `[quran]` tags taken away, the
 * common entities read, the words as stored (with their tashkeel).
 *
 * @param html - the HTML or plain text
 * @returns the plain text
 */
export function plainText(html: string): string {
  return html
    .replace(SUNNAH_TAG, '')
    .replace(/<br\s*\/?>|<\/p>/gi, '\n')
    .replace(HTML_TAG, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
