import { DtoDuaItem } from '@shared/schema/response/dua';
import { adhkarPlainText } from '@shared/utils/adhkar-text';
import { matchesSearch } from '@shared/utils/search-key';

/** Which duas are shown (the author, 2026-11-20): all, those from the Quran, or those from the Sunnah. */
export type DuaOrigin = 'all' | 'quran' | 'sunnah';

/**
 * Where a dua comes from: the book's duas from the Quran are the ones written between ﴿ ﴾.
 *
 * @param item the dua
 * @returns its origin
 */
export function originOf(item: DtoDuaItem): Exclude<DuaOrigin, 'all'> {
  return item.body.quran.length > 0 ? 'quran' : 'sunnah';
}

/** The start of words to be said: «, or ﴿ with at most the isti'adhah, the basmala or «اللهم» before it. */
const SAID = /^(?:«|[^:⟦]{0,80}﴿)/;

/**
 * Whether an item is words to be said — a dua, an ayah to recite, a dhikr with a count, a hadith — and not a point or a
 * paragraph of explanation.
 *
 * @param item the item
 * @returns whether it gets a card with its tools
 */
export function isSaid(item: DtoDuaItem): boolean {
  return !item.heading && (item.repeatCount !== null || SAID.test(item.body.text));
}

/**
 * The items shown for a filter and a search. While either is on, only the numbered duas are kept.
 *
 * @param items the chapter's items
 * @param origin the filter
 * @param query what the visitor typed
 * @returns the items, in order
 */
export function shownItems(items: readonly DtoDuaItem[], origin: DuaOrigin, query: string): readonly DtoDuaItem[] {
  if (origin === 'all' && !query.trim()) {
    return items;
  }
  return items.filter(
    (i) =>
      i.number !== null &&
      (origin === 'all' || originOf(i) === origin) &&
      matchesSearch(adhkarPlainText(i.body) + ' ' + i.number, query),
  );
}
