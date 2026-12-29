/**
 * Every section of the product (F1 – F55, `tajweed-docs/AGENTS.md` §2) in design 7's groups, with where it stands on
 * the web. The names come from the design (`feature.f<n>`); the state is ours, kept here so the home page, «كل
 * الأقسام» and the page of a section that is not ready yet never disagree.
 */

/** How a section stands on the web: its own page, a part of another page, not ready yet, or a phone feature only. */
export type SectionState = 'ready' | 'inside' | 'waiting' | 'phones';

/** Why a section is not ready yet — the product's rule is that nothing is shown before its source is verified (§6). */
export type SectionReason = 'permission' | 'reviewer' | 'edition' | 'key' | 'recordings';

/** One section. */
export interface Section {
  /** Its feature number, e.g. `f12`; its name is the text `feature.f12`. */
  readonly id: string;
  /** Where it stands on the web. */
  readonly state: SectionState;
  /** The path under `/<lang>/` of its page, or of the page that holds it. */
  readonly path?: string;
  /** Why it waits, for a section not ready yet. */
  readonly reason?: SectionReason;
}

/** A group of design 7's «كل الأقسام». */
export interface SectionGroup {
  /** The group, e.g. `quran`; its name is the text `sections.group.quran`. */
  readonly id: string;
  /** Its sections, in order. */
  readonly sections: readonly Section[];
}

/**
 * The sections by group, in the order the author approved on 2026-12-29. Waiting: tajweed (the King
 * Fahd Complex's «التجويد الميسر», letter 01d), offline listening
 * (EveryAyah), the guides (letter 13), ethics and manners (Dorar's key), the adhan
 * (recordings, letter 14); the books, the Lives and the names of the Prophet ﷺ wait for their
 * editions. F34 is the word meanings alone until «أسباب النزول» has a book, and is named so (`tools/extra-texts.json`).
 */
export const SECTION_GROUPS: readonly SectionGroup[] = [
  {
    id: 'quran',
    sections: [
      { id: 'f2', state: 'ready', path: 'quran' },
      { id: 'f16', state: 'ready', path: 'search' },
      { id: 'f5', state: 'inside', path: 'quran' },
      { id: 'f25', state: 'inside', path: 'quran' },
      { id: 'f26', state: 'inside', path: 'quran' },
      { id: 'f33', state: 'inside', path: 'quran' },
      { id: 'f34', state: 'inside', path: 'quran' },
      { id: 'f6', state: 'waiting', reason: 'permission' },
    ],
  },
  {
    id: 'listen',
    sections: [
      { id: 'f3', state: 'ready', path: 'recitation' },
      { id: 'f4', state: 'inside', path: 'kids' },
      { id: 'f7', state: 'ready', path: 'radio' },
      { id: 'f11', state: 'inside', path: 'recitation' },
      { id: 'f28', state: 'waiting', reason: 'permission' },
    ],
  },
  {
    id: 'hifz',
    sections: [
      { id: 'f30', state: 'ready', path: 'hifz' },
      { id: 'f31', state: 'ready', path: 'khatma' },
      { id: 'f32', state: 'ready', path: 'notes' },
    ],
  },
  {
    id: 'prayer',
    sections: [
      { id: 'f8', state: 'ready', path: 'prayer' },
      { id: 'f10', state: 'ready', path: 'qibla' },
      { id: 'f27', state: 'ready', path: 'hijri' },
      { id: 'f36', state: 'inside', path: 'prayer' },
      { id: 'f35', state: 'ready', path: 'islamic-days' },
      { id: 'f37', state: 'ready', path: 'tracker' },
      { id: 'f46', state: 'ready', path: 'mosques' },
      { id: 'f9', state: 'waiting', reason: 'recordings' },
    ],
  },
  {
    id: 'dhikr',
    sections: [
      { id: 'f12', state: 'ready', path: 'adhkar' },
      { id: 'f24', state: 'ready', path: 'misbaha' },
      { id: 'f23', state: 'ready', path: 'duas' },
      { id: 'f38', state: 'ready', path: 'ruqyah' },
    ],
  },
  {
    id: 'topics',
    sections: [{ id: 'f54', state: 'ready', path: 'topics' }],
  },
  {
    id: 'know',
    sections: [
      { id: 'f39', state: 'ready', path: 'names' },
      { id: 'f13', state: 'ready', path: 'hadith' },
      { id: 'f29', state: 'ready', path: 'virtues' },
      { id: 'f52', state: 'ready', path: 'dictionary' },
      { id: 'f14', state: 'waiting', reason: 'edition' },
      { id: 'f48', state: 'waiting', reason: 'edition' },
      { id: 'f49', state: 'waiting', reason: 'key' },
      { id: 'f50', state: 'waiting', reason: 'key' },
    ],
  },
  {
    id: 'lives',
    sections: [
      { id: 'f20', state: 'waiting', reason: 'edition' },
      { id: 'f55', state: 'waiting', reason: 'edition' },
      { id: 'f22', state: 'waiting', reason: 'edition' },
      { id: 'f21', state: 'waiting', reason: 'edition' },
      { id: 'f51', state: 'waiting', reason: 'edition' },
    ],
  },
  {
    id: 'guides',
    sections: [
      { id: 'f41', state: 'ready', path: 'kids' },
      { id: 'f42', state: 'ready', path: 'zakat' },
      { id: 'f40', state: 'waiting', reason: 'permission' },
    ],
  },
  {
    id: 'app',
    sections: [
      { id: 'f1', state: 'inside', path: 'settings' },
      { id: 'f18', state: 'inside', path: 'settings' },
      { id: 'f47', state: 'inside', path: 'settings' },
      { id: 'f17', state: 'ready', path: 'sources' },
      { id: 'f19', state: 'ready', path: 'why' },
      { id: 'f53', state: 'ready', path: 'guide' },
      { id: 'f15', state: 'ready', path: 'about' },
      { id: 'f43', state: 'phones' },
      { id: 'f44', state: 'phones' },
      { id: 'f45', state: 'phones' },
    ],
  },
];

/**
 * A section by its feature number.
 *
 * @param id - e.g. `f12`
 * @returns the section, or `undefined` for an unknown number
 */
export function findSection(id: string): Section | undefined {
  for (const g of SECTION_GROUPS) {
    const s = g.sections.find((x) => x.id === id);
    if (s) {
      return s;
    }
  }
  return undefined;
}

/**
 * The link of a section: its page (or the page that holds it), or the page that says why it is not ready yet.
 *
 * @param lang - the interface language
 * @param section - the section
 * @returns the router commands, or `null` for a phone feature
 */
export function sectionLink(lang: string, section: Section): string[] | null {
  if (section.state === 'phones') {
    return null;
  }
  return section.path ? ['/', lang, section.path] : ['/', lang, 'sections', section.id];
}
