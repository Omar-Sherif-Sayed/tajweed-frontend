import { DtoTextRange } from '@shared/schema/response/dictionary';

/** A piece of a text, tinted or not. */
export interface TextPiece {
  /** Its characters, unchanged. */
  readonly text: string;
  /** Whether it is a place found by the search. */
  readonly found: boolean;
}

/**
 * Cuts a text at the places found, for tinting: the pieces put together are the text, character for character.
 *
 * @param text the text as received
 * @param marks the places found, in order
 * @returns the pieces, in order
 */
export function textPieces(text: string, marks: readonly DtoTextRange[]): TextPiece[] {
  const pieces: TextPiece[] = [];
  let at = 0;
  for (const { start, end } of marks) {
    if (start < at || end <= start || end > text.length) {
      continue;
    }
    if (start > at) {
      pieces.push({ text: text.slice(at, start), found: false });
    }
    pieces.push({ text: text.slice(start, end), found: true });
    at = end;
  }
  if (at < text.length) {
    pieces.push({ text: text.slice(at), found: false });
  }
  return pieces;
}
