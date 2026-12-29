import { routes } from '../../app.routes';
import ar from '../../../i18n/ar.json';
import { SECTION_GROUPS, findSection, sectionLink } from './sections';

/**
 * A text of the Arabic file by its dotted key.
 *
 * @param key - e.g. `feature.f12`
 * @returns the text, or `undefined`
 */
function text(key: string): unknown {
  return key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], ar);
}

/** Every page path under `/:lang`. */
const PAGES = new Set((routes.find((r) => r.path === ':lang')?.children ?? []).map((r) => r.path));

describe('sections', () => {
  const all = SECTION_GROUPS.flatMap((g) => g.sections);

  it('orders the groups and keeps available features first, including F19', () => {
    expect(SECTION_GROUPS.map((group) => group.id)).toEqual([
      'quran', 'listen', 'hifz', 'prayer', 'dhikr', 'topics', 'know', 'lives', 'guides', 'app',
    ]);
    for (const group of SECTION_GROUPS) {
      const waiting = group.sections.map((s) => Number(s.state === 'waiting' || s.state === 'phones'));
      expect(waiting).toEqual([...waiting].sort());
    }
    expect(findSection('f19')).toMatchObject({ state: 'ready', path: 'why' });
  });

  it('lists every feature F1 – F55 exactly once', () => {
    expect(all.map((s) => Number(s.id.slice(1))).sort((a, b) => a - b)).toEqual(
      Array.from({ length: 55 }, (_, i) => i + 1),
    );
  });

  it('gives every ready section a page of the web, and every waiting one a reason', () => {
    for (const s of all) {
      if (s.state === 'ready' || s.state === 'inside') {
        expect(PAGES.has(s.path), `${s.id} → ${s.path}`).toBe(true);
      } else {
        expect(s.path, s.id).toBeUndefined();
      }
      if (s.state === 'waiting') {
        expect(s.reason, s.id).toBeDefined();
      } else {
        expect(s.reason, s.id).toBeUndefined();
      }
    }
  });

  it('names every section and group in the interface texts', () => {
    for (const g of SECTION_GROUPS) {
      expect(text(`sections.group.${g.id}`), g.id).toBeTruthy();
      for (const s of g.sections) {
        expect(text(`feature.${s.id}`), s.id).toBeTruthy();
      }
    }
  });

  it('has the five Lives in their order', () => {
    expect(SECTION_GROUPS.find((g) => g.id === 'lives')!.sections.map((s) => s.id)).toEqual(['f20', 'f55', 'f22', 'f21', 'f51']);
  });

  it('links a waiting section to the page that says why, and a phone feature to nothing', () => {
    expect(sectionLink('ar', findSection('f48')!)).toEqual(['/', 'ar', 'sections', 'f48']);
    expect(sectionLink('ar', findSection('f12')!)).toEqual(['/', 'ar', 'adhkar']);
    expect(sectionLink('en', findSection('f2')!)).toEqual(['/', 'en', 'quran']);
    expect(sectionLink('ar', findSection('f44')!)).toBeNull();
    expect(findSection('f99')).toBeUndefined();
  });
});
