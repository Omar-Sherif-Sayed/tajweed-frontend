import { DtoWordRoot } from '@shared/schema/response/dictionary';
import { DtoAyah } from '@shared/schema/response/quran';
import { ayahWords } from './ayah-words';

/** A test text of six parts — not an ayah. */
const AYAH = { text: 'a b c d ۚ e', basmalaWordCount: 0 } as DtoAyah;

/** A root at a place. */
const at = (word: number, root: string): DtoWordRoot => ({ word, root, first: { dictionary: 'mufradat', number: word, head: root } });

describe('ayahWords', () => {
  it('puts each root beside its word and leaves the text as it is', () => {
    const words = ayahWords(AYAH, [at(1, 'x'), at(5, 'y'), at(5, 'z')]);
    expect(words.map((w) => w.text).join(' ')).toBe(AYAH.text);
    expect(words.map((w) => w.root)).toEqual([null, 'x', null, null, null, 'y']);
    expect(words[5].entry?.number).toBe(5);
  });

  it('leaves out the basmala before the ayah, and keeps the places of the words after it', () => {
    const words = ayahWords({ ...AYAH, basmalaWordCount: 4 }, [at(0, 'x'), at(5, 'y')]);
    expect(words.map((w) => w.text)).toEqual(['ۚ', 'e']);
    expect(words[1].root).toBe('y');
  });
});
