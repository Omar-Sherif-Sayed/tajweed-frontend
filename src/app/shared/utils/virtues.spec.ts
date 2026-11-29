import { isAuthentic, VIRTUE_CATEGORIES } from './virtues';

/** The virtues' rule — F29: authentic hadiths only. */
describe('virtues', () => {
  it('keeps sahih and hasan as HadeethEnc writes them', () => {
    expect(isAuthentic('صحيح')).toBe(true);
    expect(isAuthentic('حسن')).toBe(true);
    expect(isAuthentic('حسن صحيح')).toBe(true);
  });

  it('leaves out weak, fabricated and ungraded narrations', () => {
    expect(isAuthentic('ضعيف')).toBe(false);
    expect(isAuthentic('موضوع')).toBe(false);
    expect(isAuthentic('حسن لغيره، وفي إسناده ضعيف')).toBe(false);
    expect(isAuthentic(null)).toBe(false);
    expect(isAuthentic('')).toBe(false);
  });

  it('lists each category once', () => {
    expect(new Set(VIRTUE_CATEGORIES).size).toBe(VIRTUE_CATEGORIES.length);
  });
});
