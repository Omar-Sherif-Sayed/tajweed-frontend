import { DtoAdhkarQuran, DtoAdhkarText } from '@shared/schema/response/adhkar';
import { displayText } from './tashkeel';

/** Words of the book, as printed. */
export interface AdhkarWords {
  /** The piece's kind. */
  readonly kind: 'text';
  /** The words. */
  readonly text: string;
}

/** A footnote mark. */
export interface AdhkarMark {
  /** The piece's kind. */
  readonly kind: 'mark';
  /** The footnote's place in the text's list, from 1. */
  readonly index: number;
}

/** A Quran passage, shown from the Tanzil text in place of the book's letters (AGENTS.md §6.1). */
export interface AdhkarPassage {
  /** The piece's kind. */
  readonly kind: 'quran';
  /** The passage. */
  readonly passage: DtoAdhkarQuran;
}

/** A passage of a book of science or geography that is not shown: the visitor reads why, in their language. */
export interface AdhkarHidden {
  /** The piece's kind. */
  readonly kind: 'hidden';
}

/** A piece of a text of «حصن المسلم», in reading order. */
export type AdhkarSegment = AdhkarWords | AdhkarMark | AdhkarPassage | AdhkarHidden;

/** What stands in a text in place of a passage that is not shown (the author's words, 2026-12-30). */
export const HIDDEN_PASSAGE = '[غير ظاهر لتعارضه مع سياسات الموقع]';

/** A footnote mark `⟦page:marker⟧`, a Quran passage `﴿…﴾` of the book's text, or a passage that is not shown. */
const TOKEN = /⟦(\d+:\d+)⟧|﴿[^﴾]*﴾|\[غير ظاهر لتعارضه مع سياسات الموقع\]/g;

/**
 * Splits a text of the book into its words, its footnote marks and its Quran passages. The n-th ﴿ ﴾ becomes the
 * passage whose `occurrence` is n — the book's own letters inside it are never shown, the Tanzil words are; a mark
 * becomes the number of its footnote in the text's list. Nothing of the book's words is changed.
 *
 * @param body - the text with its footnotes and passages
 * @returns the pieces, in order
 */
export function adhkarSegments(body: DtoAdhkarText): AdhkarSegment[] {
  const out: AdhkarSegment[] = [];
  let last = 0;
  let occurrence = 0;
  for (const m of body.text.matchAll(TOKEN)) {
    if (m.index > last) {
      out.push({ kind: 'text', text: body.text.slice(last, m.index) });
    }
    if (m[1]) {
      const index = body.footnotes.findIndex((f) => f.mark === m[1]) + 1;
      if (index > 0) {
        out.push({ kind: 'mark', index });
      }
    } else if (m[0] === HIDDEN_PASSAGE) {
      out.push({ kind: 'hidden' });
    } else {
      occurrence++;
      const passage = body.quran.find((q) => q.occurrence === occurrence);
      if (passage) {
        out.push({ kind: 'quran', passage });
      }
    }
    last = m.index + m[0].length;
  }
  if (last < body.text.length) {
    out.push({ kind: 'text', text: body.text.slice(last) });
  }
  return out;
}

/**
 * Whether a text of a book, or a footnote of it, is written with a tashkeel that can be hidden: some books have none.
 *
 * @param body - the text
 * @returns whether hiding the tashkeel changes anything
 */
export function hasTashkeel(body: DtoAdhkarText): boolean {
  return [body.text, ...body.footnotes.map((f) => f.text)].some((t) => displayText(t, false) !== t);
}

/**
 * The text without its marks and with each passage's Tanzil words — for copying or sharing a dhikr.
 *
 * @param body - the text
 * @returns plain text
 */
export function adhkarPlainText(body: DtoAdhkarText): string {
  return adhkarSegments(body)
    .map((s) =>
      s.kind === 'text'
        ? s.text
        : s.kind === 'quran'
          ? '﴿' + s.passage.ayahs.map((a) => a.text).join(' ') + '﴾'
          : s.kind === 'hidden'
            ? HIDDEN_PASSAGE
            : '',
    )
    .join('');
}
