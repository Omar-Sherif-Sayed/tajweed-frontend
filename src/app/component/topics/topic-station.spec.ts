import { provideHttpClient } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTanStackQuery, QueryClient } from '@tanstack/angular-query-experimental';
import { DtoCollectionHadith } from '@shared/schema/response/hadith';
import { DtoTopicPassage, DtoTopicStation } from '@shared/schema/response/topic';
import { QuranService } from '@shared/service/integration/quran/quran.service';
import { TopicService } from '@shared/service/integration/topic/topic.service';
import { TopicProgressService } from '@shared/service/topic-progress.service';
import { TopicStationComponent } from './topic-station';

/**
 * A made-up hadith.
 *
 * @param number its number
 * @param body its words
 * @param grade its grade
 * @returns the hadith
 */
function hadith(number: string, body: string, grade: string): DtoCollectionHadith {
  return {
    number,
    chapterKey: '1',
    sourceUrl: 'https://example.test/' + number,
    texts: [{ language: 'ar', chapterNumber: null, chapterTitle: 'TEST CARD TITLE', body, urn: null, grades: [{ gradedBy: 'TEST', grade }] }],
  };
}

/**
 * A made-up passage.
 *
 * @param ayah its ayah
 * @returns the passage
 */
function passage(ayah: number): DtoTopicPassage {
  return { surah: 2, surahName: 'TEST', ayahFrom: ayah, ayahTo: ayah, ayahs: [{ number: ayah, text: 'words ' + ayah, fromStart: true, toEnd: true }], tafsir: ['<p>TEST TAFSIR</p>'] };
}

/** A made-up station: two chapters, one weak hadith, five ayahs of the explanation. */
const STATION: DtoTopicStation = {
  topic: { code: 'test-topic', nameAr: 'TEST TOPIC', stations: 2, hadiths: 4, passages: 1, opening: null },
  position: 1,
  title: 'TEST STATION',
  path: ['TEST STATION', 'TEST SECOND'],
  quoted: [passage(9)],
  tafsirName: 'TEST BOOK',
  explained: [1, 3, 5, 7, 11].map(passage),
  chapters: ['one', 'two'].map((name) => ({
    place: { collection: name, titleAr: 'TEST ' + name, titleEn: null, book: { number: '1', nameAr: null, nameEn: null, hadithStartNumber: null, hadithEndNumber: null, hadithCount: 2 } },
    texts: [{ language: 'ar', number: '1', title: 'CHAPTER <a href="https://quran.com/2/9">' + name + '</a>', intro: '<p>INTRO <a href="https://quran.com/2/9">linked</a></p>' }],
    hadiths: name === 'one' ? [hadith('10', 'a longer text', 'صحيح'), hadith('11', 'short', 'حسن')] : [hadith('20', 'only', 'Sahih'), hadith('21', 'weak one', "Da'if")],
  })),
  scholars: ([['TADHKIRA', 4], ['TADHKIRA', 7], ['HADI_ARWAH', 2], ['NUZHAT_IDRISI', 16, 18, 19], ['NUZHAT_IDRISI', 16, 31, 31], ['NUZHAT_IDRISI', 53]] as const).map(([book, number, itemFrom = null, itemTo = null]) => ({
    book, bookTitle: 'TEST ' + book, author: 'TEST AUTHOR', number, title: 'SCHOLAR ' + number, itemFrom, itemTo, opening: itemFrom && 'OPENING ' + itemFrom,
  })),
  links: [],
  credits: [{ name: 'TEST SOURCE', url: 'https://example.test', terms: '' }],
};

describe('TopicStationComponent', () => {
  it('puts the ayahs first, one hadith of each chapter, and the weak one behind a button', async () => {
    const open = vi.fn();
    TestBed.configureTestingModule({
      imports: [TopicStationComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        provideTranslateService(),
        provideTanStackQuery(new QueryClient()),
        { provide: TopicService, useValue: { getStation: () => Promise.resolve(STATION) } },
        { provide: QuranService, useValue: { getSurahs: () => Promise.resolve([]) } },
        { provide: TopicProgressService, useValue: { opened: signal({}), open } },
      ],
    });
    const fixture = TestBed.createComponent(TopicStationComponent);
    fixture.componentRef.setInput('topic', 'test-topic');
    fixture.componentRef.setInput('station', '1');
    const el = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.querySelector('h1')?.textContent).toContain('TEST STATION');
    });
    const text = el.textContent!;
    expect(text.indexOf('words 9')).toBeLessThan(text.indexOf('words 1'));
    expect(text.indexOf('words 1')).toBeLessThan(text.indexOf('CHAPTER one'));
    expect(el.querySelectorAll('[data-explained] tj-topic-passage')).toHaveLength(3);
    const shown = () => [...el.querySelectorAll('[data-chapter] tj-hadith-card')].map((c) => c.textContent!);
    expect(shown()).toHaveLength(2);
    expect(shown()[0]).toContain('a longer text');
    expect(shown().join()).not.toContain('TEST CARD TITLE');
    expect(el.querySelector('details.weak')!.textContent).toContain('weak one');
    expect(el.querySelector('.intro a')).toBeNull();
    expect(el.querySelector('.intro')!.textContent).toContain('linked');
    expect(open).toHaveBeenCalledWith('test-topic', 1);
    // The scholars come last, each book once, and a chapter opens in its book.
    expect(text.indexOf('CHAPTER two')).toBeLessThan(text.indexOf('SCHOLAR 4'));
    expect([...el.querySelectorAll('[data-scholars] h3')].map((h) => h.textContent)).toEqual(['TEST TADHKIRA — TEST AUTHOR', 'TEST HADI_ARWAH — TEST AUTHOR', 'TEST NUZHAT_IDRISI — TEST AUTHOR']);
    expect([...el.querySelectorAll('[data-scholars] a.design-row')].map((a) => a.getAttribute('href')!.slice(3))).toEqual(['/books/4?list=tadhkira', '/books/7?list=tadhkira', '/books/2?list=hadi', '/books/16?list=nuzhat&at=18&to=19', '/books/16?list=nuzhat&at=31&to=31', '/books/53?list=nuzhat']);
    // Texts of a part are told apart by their first words; a whole part is a title alone.
    expect([...el.querySelectorAll('[data-scholars] .opening')].map((o) => o.textContent)).toEqual(['OPENING 18', 'OPENING 31']);
    // A part with a map shows it once, and it opens the part.
    expect([...el.querySelectorAll('tj-book-maps a')].map((a) => a.getAttribute('href')!.slice(3))).toEqual(['/books/16?list=nuzhat']);
    expect(el.querySelector('tj-book-maps img')!.getAttribute('src')).toBe('figures/nuzhat/2-5.webp');

    el.querySelectorAll<HTMLButtonElement>('.choices button')[1].click();
    fixture.detectChanges();
    expect(shown()).toHaveLength(3);
    expect(shown().join()).not.toContain('weak one');

    el.querySelector<HTMLButtonElement>('[data-explained] tj-button button')!.click();
    fixture.detectChanges();
    expect(el.querySelectorAll('[data-explained] tj-topic-passage')).toHaveLength(5);
  });
});
