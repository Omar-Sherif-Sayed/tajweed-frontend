import { numberFormat, intlLocale, localDigits, localDistance, localDuration, plainNumber, localClock } from './digits';

describe('the digits of the interface', () => {
  it('writes numbers in Arabic with the digits of the mushaf', () => {
    expect(new Intl.NumberFormat(intlLocale('ar'), { useGrouping: false }).format(604)).toBe('٦٠٤');
  });

  it('makes a format once for the same locale and options, and another for others', () => {
    expect(numberFormat('ar-EG', { useGrouping: false })).toBe(numberFormat('ar-EG', { useGrouping: false }));
    expect(numberFormat('ar-EG', { useGrouping: false }).format(1286)).toBe('١٢٨٦');
    expect(numberFormat(['en']).format(1286)).toBe('1,286');
    expect(numberFormat(['en'], { useGrouping: false }).format(1286)).toBe('1286');
  });

  it('leaves the other languages as their own locale writes them', () => {
    expect(intlLocale('ur')[0]).toBe('ur');
    expect(localDistance(1.24, 'kilometer', 'en')).toBe('1.2 km');
    expect(localDistance(1.24, 'kilometer', 'ps')).toBe('۱٫۲ km');
    expect(localDigits('1967', 'fa')).toBe('1967');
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

describe('the time of a recording', () => {
  it('is written in the digits of the interface, with hours only when there are any', () => {
    expect(localClock(247_900, 'ar')).toBe('٤:٠٧');
    expect(localClock(3_723_000, 'ar')).toBe('١:٠٢:٠٣');
    expect(localClock(247_900, 'en')).toBe('4:07');
    expect(localClock(-5, 'fa')).toBe('۰:۰۰');
  });
});

describe('a length of time', () => {
  it('is written with its unit in every language, also those the browser lacks', () => {
    expect(localDuration(88, 'minute', 'ar')).toContain('٨٨');
    expect(localDuration(2, 'year', 'ar')).toBe('سنتان');
    expect(localDuration(10, 'year', 'en')).toBe('10 years');
    for (const lang of ['ha', 'ps', 'uz'] as const) {
      expect(localDuration(12, 'year', lang), lang).not.toMatch(/year|\byr\b/);
    }
  });
});
