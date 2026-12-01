import { translationText } from './quran-text';

/** A translation's text for reading — its words as received, its footnote marks taken out. */
describe('translationText', () => {
  it('takes out the footnote marks and keeps every word', () => {
    expect(translationText('In the name of Allāh,<sup foot_note=312379>1</sup> the Entirely Merciful.<sup foot_note=312380>2</sup>')).toBe(
      'In the name of Allāh, the Entirely Merciful.',
    );
    expect(translationText('The Most Merciful [who is] above the Throne established.')).toBe(
      'The Most Merciful [who is] above the Throne established.',
    );
  });
});
