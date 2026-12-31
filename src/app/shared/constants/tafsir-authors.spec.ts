import { tafsirAuthor } from './tafsir-authors';

describe('tafsirAuthor', () => {
  it('names the author in Arabic', () => {
    expect(tafsirAuthor({ id: 93, authorAr: 'Waseet' })).toBe('محمد سيد طنطاوي');
  });

  it('keeps the name of the source for a tafsir it does not know', () => {
    expect(tafsirAuthor({ id: 9999, authorAr: 'TEST ONLY' })).toBe('TEST ONLY');
  });
});
