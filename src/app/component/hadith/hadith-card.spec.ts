import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { DtoCollectionHadith, DtoHadithPlace } from '@shared/schema/response/hadith';
import { HadithCardComponent } from './hadith-card';

/** Where the made-up hadiths stand. */
const PLACE: DtoHadithPlace = {
  collection: 'test-book',
  titleAr: 'TEST TITLE',
  titleEn: null,
  book: { number: '1', nameAr: 'TEST SECTION', nameEn: null, hadithStartNumber: null, hadithEndNumber: null, hadithCount: 1 },
};

/** A made-up text of a book of its own edition, with one ayah passage. */
const OWN: DtoCollectionHadith = {
  number: null,
  chapterKey: '1',
  sourceUrl: 'https://example.test/book',
  page: 5,
  texts: [
    {
      language: 'ar',
      chapterNumber: null,
      chapterTitle: 'TEST CHAPTER',
      body: 'TEST <b>one</b> ﴿book letters﴾\nTEST two',
      grades: [],
      urn: null,
      quran: [
        { occurrence: 1, surah: 112, surahName: 'TEST', ayahFrom: 1, ayahTo: 1, ayahs: [{ number: 1, text: 'tanzil words', fromStart: true, toEnd: true }] },
      ],
    },
  ],
};

/**
 * Draws a card.
 *
 * @param hadith the hadith
 * @returns its element
 */
function card(hadith: DtoCollectionHadith): HTMLElement {
  TestBed.configureTestingModule({ imports: [HadithCardComponent], providers: [provideHttpClient(), provideRouter([]), provideTranslateService()] });
  const fixture = TestBed.createComponent(HadithCardComponent);
  fixture.componentRef.setInput('hadith', hadith);
  fixture.componentRef.setInput('place', PLACE);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('HadithCardComponent', () => {
  it('shows the text of a book of its own edition as printed, its Quran from the mushaf, and links to its book', () => {
    const el = card(OWN);
    const text = el.querySelector('tj-adhkar-text')!.textContent!;
    expect(text).toContain('TEST <b>one</b>');
    expect(text).toContain('tanzil words');
    expect(text).not.toContain('book letters');
    expect(el.textContent).toContain('dua.page');
    expect(el.textContent).not.toContain('hadith.number');
    expect(el.textContent).toContain('dua.onShamela');
  });

  it('shows a hadith of sunnah.com as its HTML, with its grade and its page there', () => {
    const el = card({
      number: '8a',
      chapterKey: null,
      sourceUrl: 'https://sunnah.com/test',
      texts: [{ language: 'ar', chapterNumber: null, chapterTitle: null, body: '<p>TEST</p>', grades: [{ gradedBy: 'X', grade: 'TEST GRADE' }], urn: 1 }],
    });
    expect(el.querySelector('tj-adhkar-text')).toBeNull();
    expect(el.querySelector('article p')!.textContent).toBe('TEST');
    expect(el.textContent).toContain('TEST GRADE');
    expect(el.textContent).toContain('hadith.onSunnahCom');
    expect(el.textContent).not.toContain('dua.page');
  });
});
