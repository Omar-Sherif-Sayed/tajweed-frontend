import { DtoDictionaryLink, DtoWordRoot } from '@shared/schema/response/dictionary';
import { DtoAyah } from '@shared/schema/response/quran';

/** A word of an ayah (or a pause mark between two words), and the entry of the dictionary it opens. */
export interface AyahWord {
  /** Its characters, exactly as in the ayah's text. */
  readonly text: string;
  /** Its root, or nothing when it does not lead to the dictionary. */
  readonly root: string | null;
  /** The entry to open, or nothing. */
  readonly entry: DtoDictionaryLink | null;
}

/**
 * Cuts an ayah at its spaces and puts each root beside its word: the parts put together with spaces are the text,
 * character for character, without the basmala written before the ayah.
 *
 * @param ayah the ayah as received
 * @param roots the words that lead to the dictionary, by their place in the text
 * @returns the parts, in order
 */
export function ayahWords(ayah: DtoAyah, roots: readonly DtoWordRoot[]): AyahWord[] {
  const byPlace = new Map<number, DtoWordRoot>();
  for (const r of roots) {
    if (!byPlace.has(r.word)) {
      byPlace.set(r.word, r);
    }
  }
  return ayah.text
    .split(' ')
    .map((text, i) => ({ text, root: byPlace.get(i)?.root ?? null, entry: byPlace.get(i)?.first ?? null }))
    .slice(ayah.basmalaWordCount);
}
