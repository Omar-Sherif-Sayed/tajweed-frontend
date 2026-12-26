import { searchKey } from './search-key';

/** The signs written inside a Latin word for a hamza, an ayn or a genitive: they do not count (the backend's rule). */
const APOSTROPHES = /['’‘`´ʿʾʼʻ]/g;

/** A word as it stands in a text: letters with their marks, digits, the tatweel, and the signs of {@link APOSTROPHES}. */
const WORD = /[\p{L}\p{M}\p{N}ـ'’‘`´ʿʾʼʻ]+/gu;

/** HTML tags and entities: never looked into. */
const MARKUP = /(<[^>]*>|&[#a-zA-Z0-9]{1,8};)/;

/** A piece of a text: found by the search, or not. */
export interface FoundPiece {
  /** Its text, as stored. */
  readonly text: string;
  /** Whether it is a word that holds a word typed. */
  readonly found: boolean;
}

/**
 * The words typed, as the backend's hadith search compares them. A single letter is left out beside longer words: it
 * would tint half the text.
 *
 * @param query - what the visitor typed
 * @returns the words
 */
function typedWords(query: string): string[] {
  const words = searchKey(query.replace(APOSTROPHES, '')).split(' ').filter((w) => w);
  const long = words.filter((w) => w.length > 1);
  return long.length ? long : words;
}

/**
 * Cuts a plain text at the words that hold a word typed, so that they can be tinted. The pieces joined are the text,
 * unchanged.
 *
 * @param text - the text
 * @param query - what the visitor typed
 * @returns the pieces
 */
export function foundPieces(text: string, query: string): readonly FoundPiece[] {
  const words = typedWords(query);
  if (!words.length) {
    return [{ text, found: false }];
  }
  const pieces: FoundPiece[] = [];
  let last = 0;
  for (const m of text.matchAll(WORD)) {
    const key = searchKey(m[0].replace(APOSTROPHES, ''));
    if (words.some((w) => key.includes(w))) {
      if (m.index > last) {
        pieces.push({ text: text.slice(last, m.index), found: false });
      }
      pieces.push({ text: m[0], found: true });
      last = m.index + m[0].length;
    }
  }
  if (last < text.length) {
    pieces.push({ text: text.slice(last), found: false });
  }
  return pieces;
}

/**
 * An HTML text with the found words inside `<mark>`: its tags, entities and letters are otherwise as they were.
 *
 * @param html - the HTML
 * @param query - what the visitor typed; nothing marks nothing
 * @returns the HTML for display
 */
export function markFound(html: string, query: string): string {
  if (!query.trim()) {
    return html;
  }
  return html
    .split(MARKUP)
    .map((part, i) =>
      i % 2
        ? part
        : foundPieces(part, query)
            .map((p) => (p.found ? `<mark class="found">${p.text}</mark>` : p.text))
            .join(''),
    )
    .join('');
}
