import { DATE_NAMES } from '@shared/constants/date-names';
import { dateFormat, daysFromNow } from './dates';
import { intlLocale } from './digits';

/** Friday 25 December 2026, 3:03 in the morning: 16 Rajab 1448. */
const DAY = new Date(2026, 11, 25, 3, 3);

/** The Hijri calendar the interface uses. */
const HIJRI = 'islamic-umalqura';

describe('the dates of the interface', () => {
  it('leaves the platform to write the languages it knows', () => {
    const options = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } as const;
    for (const lang of ['en', 'de', 'fa', 'ur', 'ja']) {
      expect(dateFormat(lang, options).format(DAY)).toBe(new Intl.DateTimeFormat(lang, options).format(DAY));
      expect(dateFormat(lang, options, HIJRI).format(DAY)).toBe(new Intl.DateTimeFormat(`${lang}-u-ca-${HIJRI}`, options).format(DAY));
    }
    expect(dateFormat('ar', { hour: 'numeric', minute: '2-digit' }).format(DAY)).toContain('٣:٠٣');
    const hijri = dateFormat('ar', { day: 'numeric', month: 'long', year: 'numeric' }, HIJRI).format(DAY);
    expect(hijri).toContain('١٦ رجب ١٤٤٨');
    expect(hijri).not.toMatch(/[0-9]/);
  });

  it('writes Hausa, Pashto and Uzbek, which Chrome lacks', () => {
    const full = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } as const;
    expect(dateFormat('ha', full).format(DAY)).toBe('Jummaʼa, 25 Disamba, 2026');
    expect(dateFormat('uz', full).format(DAY)).toBe('juma, 25-dekabr, 2026');
    expect(dateFormat('ps', full).format(DAY)).toBe('جمعه، ۴ مرغومی ۱۴۰۵');
    const hijri = { day: 'numeric', month: 'long', year: 'numeric' } as const;
    expect(dateFormat('ha', hijri, HIJRI).format(DAY)).toBe('16 Rajab, 1448 AH');
    expect(dateFormat('uz', hijri, HIJRI).format(DAY)).toBe('16-Rajab, 1448 hijriy');
    expect(dateFormat('ps', hijri, HIJRI).format(DAY)).toBe('۱۶ رجب ۱۴۴۸');
    expect(dateFormat('uz', { month: 'long', year: 'numeric' }, HIJRI).format(DAY)).toBe('Rajab 1448 hijriy');
    expect(dateFormat('ps', { hour: 'numeric', minute: '2-digit' }).format(DAY)).toBe('۰۳:۰۳');
    expect(daysFromNow(45, 'ps')).toBe('په ۴۵ ورځو کې');
  });

  it('has the names and numbers CLDR has, which Node carries in full', () => {
    for (const [lang, names] of Object.entries(DATE_NAMES)) {
      expect(names.months).toHaveLength(12);
      expect(new Set(names.hijriMonths).size).toBe(12);
      expect(names.weekdays[5]).toBe(new Intl.DateTimeFormat(lang, { weekday: 'long' }).format(DAY));
      expect(new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long' }).format(DAY)).toContain(names.months[lang === 'ps' ? 9 : 11]);
      for (const n of [0, 1, 2, 45]) {
        expect(daysFromNow(n, lang)).toBe(new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(n, 'day'));
      }
      expect(new Intl.NumberFormat(intlLocale(lang)).format(1234567.5)).toBe(new Intl.NumberFormat(lang).format(1234567.5));
    }
  });
});

describe('a time in Urdu', () => {
  it('is set apart from its line, so that «AM» stays after the hour; a date is not', () => {
    const at = new Date(2027, 0, 2, 5, 6);
    expect(dateFormat('ur', { hour: 'numeric', minute: '2-digit' }).format(at)).toMatch(/^\u2066.*5:06.*\u2069$/);
    expect(dateFormat('ur', { day: 'numeric', month: 'long' }).format(at)).not.toContain('\u2066');
    expect(dateFormat('ar', { hour: 'numeric', minute: '2-digit' }).format(at)).not.toContain('\u2066');
  });
});
