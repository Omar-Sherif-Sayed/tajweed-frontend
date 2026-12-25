import { intlLocale, localDigits, plainNumber } from './digits';

describe('the digits of the interface', () => {
  it('writes numbers, dates and times in Arabic with the digits of the mushaf', () => {
    expect(new Intl.NumberFormat(intlLocale('ar'), { useGrouping: false }).format(604)).toBe('٦٠٤');
    const day = new Date(2026, 11, 25, 14, 3);
    expect(new Intl.DateTimeFormat(intlLocale('ar'), { hour: 'numeric', minute: '2-digit' }).format(day)).toContain('٢:٠٣');
    const hijri = new Intl.DateTimeFormat(intlLocale('ar', 'islamic-umalqura'), { day: 'numeric', month: 'long', year: 'numeric' }).format(day);
    expect(hijri).toContain('١٤٤٨');
    expect(hijri).not.toMatch(/[0-9]/);
  });

  it('leaves the other languages as their own locale writes them', () => {
    expect(intlLocale('ur')[0]).toBe('ur');
    expect(intlLocale('ur', 'islamic-umalqura')[0]).toBe('ur-u-ca-islamic-umalqura');
    expect(localDigits('1967', 'fa')).toBe('1967');
  });

  it('keeps the Hijri calendar in a language the browser has no data for', () => {
    // «tlh» stands for Hausa and Pashto, which Chrome lacks and Node has.
    const format = new Intl.DateTimeFormat(intlLocale('tlh', 'islamic-umalqura'), { day: 'numeric', month: 'long', year: 'numeric' });
    expect(format.format(new Date(2026, 11, 25))).toContain('1448');
  });

  it('writes the digits inside a label, and the decimal point between digits only', () => {
    expect(localDigits('عام 1387 هـ. 2.5', 'ar')).toBe('عام ١٣٨٧ هـ. ٢٫٥');
  });

  it('reads a number typed with Arabic, Persian or Latin digits', () => {
    expect(plainNumber('٢٫٥')).toBe('2.5');
    expect(plainNumber('۱۲')).toBe('12');
    expect(plainNumber('-33.5')).toBe('-33.5');
    expect(plainNumber('12 ص')).toBe('12');
  });
});
