import { footnoteCount, translationText } from './quran-text';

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

/** The number shown on the folded footnotes' button — one per mark that begins a note. */
describe('footnoteCount', () => {
  it('counts the notes by their marks, and never less than one', () => {
    expect(footnoteCount('[2] Allāh is a proper name.\n[3] Ar-Raḥmān and ar-Raḥeem are two names of Allāh.')).toBe(2);
    expect(footnoteCount('[4] When referring to Allāh, the term "rabb" [see 1:2] includes …')).toBe(1);
    expect(footnoteCount('A note without a mark.')).toBe(1);
  });
});
