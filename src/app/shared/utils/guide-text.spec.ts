import { SECTION_GROUPS } from '@shared/constants/sections';
import { LANGUAGES } from '@shared/constants/languages';
import { GUIDE_PICTURES } from '@component/guide/guide-pictures';
import { guideLines } from './guide-text';

/**
 * An interface text by its dotted key.
 *
 * @param texts a language's texts
 * @param key e.g. `guide.f2`
 * @returns the text, or `undefined`
 */
function textOf(texts: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], texts);
}

describe('the guide', () => {
  it('reads what a section offers, its steps, and the names of the buttons', () => {
    expect(guideLines('What it is.\nPress [common.play], then wait.', (key) => `<${key}>`)).toEqual([
      [{ text: 'What it is.', label: false }],
      [
        { text: 'Press ', label: false },
        { text: '<common.play>', label: true },
        { text: ', then wait.', label: false },
      ],
    ]);
  });

  it('draws working sections only, each drawing with something on both screens', () => {
    const working = SECTION_GROUPS.flatMap((g) => g.sections).filter((s) => s.state === 'ready' || s.state === 'inside');
    for (const [id, screens] of Object.entries(GUIDE_PICTURES)) {
      expect(working.map((s) => s.id)).toContain(id);
      expect(screens.every((s) => Object.keys(s).length > 0), id).toBe(true);
    }
  });

  it('explains every working section in every language, and names only buttons that exist', async () => {
    const working = SECTION_GROUPS.flatMap((g) => g.sections).filter((s) => s.state === 'ready' || s.state === 'inside');
    expect(LANGUAGES).toHaveLength(22);
    for (const { code } of LANGUAGES) {
      const texts: unknown = (await import(`../../../i18n/${code}.json`)).default;
      for (const s of working) {
        const guide = textOf(texts, `guide.${s.id}`);
        expect(guide, `${code} ${s.id}`).toBeTruthy();
        guideLines(String(guide), (key) => {
          const label = textOf(texts, key);
          expect(typeof label, `${code} ${s.id} ${key}`).toBe('string');
          expect(label, `${code} ${s.id} ${key}`).not.toContain('{{');
          return key;
        });
      }
    }
  });
});
