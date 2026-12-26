/** A piece of a guide's line: plain words, or the name of a button or a page as the interface writes it. */
export interface GuidePart {
  /** The words. */
  readonly text: string;
  /** Whether it is such a name. */
  readonly label: boolean;
}

/**
 * Reads the text of a guide's section (`guide.f<n>`): its first line says what the section offers, each other line is a
 * step. `[quran.index]` in a line stands for the interface text of that key.
 *
 * @param text the text, with a line break between its lines
 * @param name gives the interface text of a key
 * @returns the lines, each in its parts
 */
export function guideLines(text: string, name: (key: string) => string): GuidePart[][] {
  return text.split('\n').map((line) =>
    line
      .split(/\[([^\]]+)\]/)
      .map((part, i) => (i % 2 ? { text: name(part), label: true } : { text: part, label: false }))
      .filter((part) => part.text),
  );
}
