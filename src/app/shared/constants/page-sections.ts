import { SECTION_GROUPS } from './sections';

/** The section an address belongs to. */
export interface PageSection {
  /** Its path under the language. */
  readonly path: string;
  /** The text key of its name. */
  readonly title: string;
  /** The text key of the guide's words about it, when there are some. */
  readonly guide?: string;
}

/** The pages that are not a section of their own in «كل الأقسام». */
const OTHERS: readonly PageSection[] = [
  { path: 'sections', title: 'sections.title', guide: 'guide.intro' },
  { path: 'settings', title: 'nav.settings', guide: 'guide.f18' },
  { path: 'privacy', title: 'nav.privacy' },
  { path: 'how', title: 'how.title' },
  { path: 'lives', title: 'nav.lives' },
];

/** Every section with a page, the longest path first, so that `lives/prophets` is found before `lives`. */
export const PAGE_SECTIONS: readonly PageSection[] = [
  ...SECTION_GROUPS.flatMap((g) => g.sections)
    .filter((s) => s.state === 'ready' && s.path)
    .map((s) => ({ path: s.path!, title: `feature.${s.id}`, guide: `guide.${s.id}` })),
  ...OTHERS,
].sort((a, b) => b.path.length - a.path.length);

/**
 * The section an address belongs to.
 *
 * @param rest the path under the language
 * @returns the section, or `undefined` for the home page
 */
export function sectionOf(rest: string): PageSection | undefined {
  return PAGE_SECTIONS.find((s) => rest === s.path || rest.startsWith(s.path + '/'));
}
