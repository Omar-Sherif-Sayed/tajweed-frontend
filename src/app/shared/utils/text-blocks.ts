import { DtoTextRange } from '@shared/schema/response/dictionary';
import { TextPiece, textPieces } from '@shared/utils/text-pieces';

/** A paragraph is not ended before it has this many letters, so that short sentences do not stand each alone. */
const LEAST_LETTERS = 80;

/** What is not counted as a letter: the vowel signs. */
const SIGNS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed]/;

/** The brackets inside which a sentence is not cut (an ayah, a quotation), and what closes each. */
const CLOSES: Readonly<Record<string, string>> = { '(': ')', '[': ']', '{': '}', '«': '»', '﴿': '﴾' };

/**
 * Where a long text is shown on a new line: at its own line ends, and after a sentence («.», «؟» or «!» before a space)
 * once the paragraph is long enough. The dots between the halves of a verse («...», «…») and what is inside brackets
 * are never cut. This is a way of showing the text only: every letter of it is in one paragraph, in its order.
 *
 * @param text the text
 * @returns the start and the end of each paragraph, without the spaces between them
 */
export function textBlocks(text: string): readonly DtoTextRange[] {
  const blocks: DtoTextRange[] = [];
  let start = 0;
  let letters = 0;
  let open: string | null = null;
  const close = (end: number): void => {
    const part = text.slice(start, end);
    if (part.trim()) {
      blocks.push({ start: start + part.length - part.trimStart().length, end: start + part.trimEnd().length });
    }
    start = end;
    letters = 0;
    open = null;
  };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '\n') {
      close(i + 1);
      continue;
    }
    letters += SIGNS.test(c) ? 0 : 1;
    if (open === null && CLOSES[c]) {
      open = CLOSES[c];
    } else if (c === open) {
      open = null;
    }
    const ends = c === '؟' || c === '!' || (c === '.' && text[i - 1] !== '.');
    if (ends && open === null && letters >= LEAST_LETTERS && text[i + 1] === ' ' && !/^\s*(?:\.|…)/.test(text.slice(i + 1, i + 4))) {
      close(i + 1);
    }
  }
  close(text.length);
  return blocks;
}

/**
 * The paragraphs of a text ({@link textBlocks}), each cut at the places of a search.
 *
 * @param text  the text
 * @param marks the places of the search in the whole text
 * @returns the pieces of each paragraph
 */
export function textBlockPieces(text: string, marks: readonly DtoTextRange[]): readonly (readonly TextPiece[])[] {
  return textBlocks(text).map((b) =>
    textPieces(
      text.slice(b.start, b.end),
      marks
        .filter((m) => m.start < b.end && m.end > b.start)
        .map((m) => ({ start: Math.max(m.start, b.start) - b.start, end: Math.min(m.end, b.end) - b.start })),
    ),
  );
}
