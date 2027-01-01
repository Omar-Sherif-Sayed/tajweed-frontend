import { describe, expect, it } from 'vitest';
import { chosenTitle } from './hadith-titles';

describe('chosenTitle', () => {
  it('gives the Arabic title to an Arabic interface and the English one to the others', () => {
    expect(chosenTitle('TEST AR', 'TEST EN', 'ar')).toEqual({ text: 'TEST AR', lang: 'ar' });
    expect(chosenTitle('TEST AR', 'TEST EN', 'fr')).toEqual({ text: 'TEST EN', lang: 'en' });
    expect(chosenTitle('TEST AR', null, 'en')).toEqual({ text: 'TEST AR', lang: 'ar' });
  });

  it('leaves out the empty braces of a chapter without a title, and no others', () => {
    expect(chosenTitle('TEST \u200f{\u200f \u200f.\u200f\u200f.\u200f}\u200f', null, 'ar').text).toBe('TEST');
    expect(chosenTitle('TEST { ONLY }', null, 'ar').text).toBe('TEST { ONLY }');
  });
});
