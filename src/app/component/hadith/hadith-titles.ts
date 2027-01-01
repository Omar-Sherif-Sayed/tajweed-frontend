/** A title in the two languages sunnah.com gives, as chosen for the interface. */
export interface ChosenTitle {
  /** The title to show. */
  readonly text: string;
  /** Its language code. */
  readonly lang: 'ar' | 'en';
}

/** The empty braces «{ ... }» sunnah.com writes where a chapter has no title of its own, with the marks of direction inside. */
const EMPTY_BRACES = /[\s\u200e\u200f]*\{[\s.\u200e\u200f]*\}[\s\u200e\u200f]*$/;

/**
 * A title in the interface language: the Arabic one for Arabic, otherwise the English one; the other when missing.
 * Empty braces at its end are left out.
 *
 * @param ar - the Arabic title
 * @param en - the English title
 * @param lang - the interface language
 * @returns the title and its language
 */
export function chosenTitle(ar: string | null, en: string | null, lang: string): ChosenTitle {
  const arabic = lang === 'ar' ? !!ar : !en;
  return { text: ((arabic ? ar : en) ?? '').replace(EMPTY_BRACES, ''), lang: arabic ? 'ar' : 'en' };
}
