import { matchesSearch, searchKey } from './search-key';

describe('searchKey', () => {
  it('ignores tashkeel, tatweel and the forms of alef, ya and ta marbuta', () => {
    expect(searchKey('المُعَلَّم')).toBe(searchKey('المعلم'));
    expect(searchKey('إبراهيم')).toBe(searchKey('ابراهيم'));
    expect(searchKey('مصطفى إسماعيل')).toBe(searchKey('مصطفي اسماعيل'));
    expect(searchKey('السـورة')).toBe(searchKey('السوره'));
  });

  it('reads Arabic-Indic and Persian digits as 0 – 9, and Latin letters without case or accents', () => {
    expect(searchKey('١١٤')).toBe('114');
    expect(searchKey('۱۱۴')).toBe('114');
    expect(searchKey('Türkçe')).toBe('turkce');
  });
});

describe('matchesSearch', () => {
  const label = 'محمود خليل الحصري · المصحف المعلم · حفص عن عاصم';

  it('finds every word typed, in any order', () => {
    expect(matchesSearch(label, 'الحصري المعلم')).toBe(true);
    expect(matchesSearch(label, 'حفص الحصرى')).toBe(true);
    expect(matchesSearch(label, 'ورش')).toBe(false);
  });

  it('lets an empty search match everything', () => {
    expect(matchesSearch(label, '  ')).toBe(true);
  });

  it('matches a number typed in either digits', () => {
    expect(matchesSearch('١١٤ · الناس', '114')).toBe(true);
  });
});

describe('searchKey and the places where a long word may be divided', () => {
  it('reads the word whole', () => {
    expect(searchKey('Auswendig\u00adlernen')).toBe('auswendiglernen');
  });
});
