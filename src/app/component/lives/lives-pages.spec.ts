import { provideHttpClient } from '@angular/common/http';
import { signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTanStackQuery, QueryClient } from '@tanstack/angular-query-experimental';
import { DtoCollectionHadith } from '@shared/schema/response/hadith';
import { DtoLife, DtoLifePartPage, DtoLifeSummary } from '@shared/schema/response/life';
import { DtoTopicPassage } from '@shared/schema/response/topic';
import { LifeService } from '@shared/service/integration/life/life.service';
import { QuranService } from '@shared/service/integration/quran/quran.service';
import { LifeProgressService } from '@shared/service/life-progress.service';
import { CompanionsIndexComponent } from './companions-index';
import { LifeDetailComponent } from './life-detail';
import { SeerahIndexComponent } from './seerah-index';

/**
 * A made-up life.
 *
 * @param code its code
 * @param nameAr its name
 * @param more what differs from the others
 * @returns the life
 */
function life(code: string, nameAr: string, more: Partial<DtoLifeSummary> = {}): DtoLifeSummary {
  return { code, nameAr, diedAh: null, groups: [], hadiths: 0, chapters: 0, surahs: [], dates: [], books: [], ...more };
}

/**
 * A made-up passage.
 *
 * @param ayah its ayah
 * @returns the passage
 */
function passage(ayah: number): DtoTopicPassage {
  return { surah: 2, surahName: 'TEST', ayahFrom: ayah, ayahTo: ayah, ayahs: [{ number: ayah, text: 'words ' + ayah, fromStart: true, toEnd: true }], tafsir: [] };
}

/** A made-up hadith. */
const HADITH: DtoCollectionHadith = {
  number: '10',
  chapterKey: '1',
  sourceUrl: 'https://example.test/10',
  texts: [{ language: 'ar', chapterNumber: null, chapterTitle: null, body: 'a made-up hadith', urn: null, grades: [{ gradedBy: 'TEST', grade: 'صحيح' }] }],
};

/** What every made-up life has. */
const LIFE: DtoLife = {
  part: 'prophets',
  life: life('test-one', 'TEST ONE', { hadiths: 1, chapters: 1, surahs: [{ surah: 2, ayahs: 3 }] as unknown as DtoLifeSummary['surahs'] }),
  groups: [],
  position: 1,
  total: 2,
  path: [],
  previous: null,
  next: { code: 'test-two', nameAr: 'TEST TWO' },
  named: [passage(1), passage(3), passage(5)],
  quoted: [{ surah: 7, surahName: 'TEST', ayahFrom: 1, ayahTo: 9 }],
  hadithChapters: [
    {
      place: { collection: 'one', titleAr: 'TEST BOOK', titleEn: null, book: { number: '1', nameAr: null, nameEn: null, hadithStartNumber: null, hadithEndNumber: null, hadithCount: 1 } },
      texts: [{ language: 'ar', number: '1', title: 'CHAPTER one', intro: null }],
      hadiths: [HADITH],
    },
  ],
  chapters: [{ book: 'TADHKIRA', bookTitle: 'TEST SCHOLAR BOOK', author: 'TEST AUTHOR', number: 4, title: 'STORY one', opening: 'it begins', words: 360 }],
  links: [],
  tafsirName: null,
  credits: [],
};

/**
 * Draws a page with made-up answers.
 *
 * @param page the page
 * @param service what the backend answers
 * @param inputs the page's inputs
 * @param open where an opened event is told
 * @returns the page drawn
 */
function draw<T>(page: Type<T>, service: object, inputs: Readonly<Record<string, unknown>>, open: (code: string) => void = () => undefined): ComponentFixture<T> {
  TestBed.configureTestingModule({
    imports: [page as Type<unknown>],
    providers: [
      provideHttpClient(),
      provideRouter([]),
      provideTranslateService(),
      provideTanStackQuery(new QueryClient()),
      { provide: LifeService, useValue: service },
      { provide: QuranService, useValue: { getSurahs: () => Promise.resolve([]) } },
      { provide: LifeProgressService, useValue: { opened: signal(new Set()), open } },
    ],
  });
  const fixture = TestBed.createComponent(page);
  Object.entries(inputs).forEach(([name, value]) => fixture.componentRef.setInput(name, value));
  return fixture;
}

describe('the pages of the Lives', () => {
  it('put the ayahs of a prophet first, then the hadiths, then the books, with his honorific', async () => {
    const open = vi.fn();
    const fixture = draw(LifeDetailComponent, { getLife: () => Promise.resolve(LIFE) }, { part: 'prophets', code: 'test-one' }, open);
    const el = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.querySelector('h1')?.textContent).toBe('TEST ONE عليه السلام');
    });
    const text = el.textContent!;
    const order = ['words 1', 'CHAPTER one', 'STORY one'].map((w) => text.indexOf(w));
    expect(order[0]).toBeGreaterThan(0);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(el.querySelectorAll('[data-named] tj-topic-passage')).toHaveLength(2);
    el.querySelector<HTMLButtonElement>('[data-named] tj-button button')!.click();
    fixture.detectChanges();
    expect(el.querySelectorAll('[data-named] tj-topic-passage')).toHaveLength(3);
    expect(open).not.toHaveBeenCalled();
  });

  it('show the date of an event in the words of every book, and remember the event', async () => {
    const open = vi.fn();
    const event: DtoLife = {
      ...LIFE,
      part: 'seerah',
      life: life('test-event', 'TEST EVENT', { dates: [{ book: 'TADHKIRA', author: 'FIRST', words: 'one date' }, { book: 'HADI_ARWAH', author: 'SECOND', words: 'another date' }] }),
      groups: [{ code: 'year-2', nameAr: 'TEST YEAR', chapterFrom: 1, chapterTo: 2 }],
      named: [],
    };
    const fixture = draw(LifeDetailComponent, { getLife: () => Promise.resolve(event) }, { part: 'seerah', code: 'test-event' }, open);
    const el = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.querySelector('h1')?.textContent).toBe('TEST EVENT');
    });
    expect([...el.querySelectorAll('.dates > div')].map((d) => d.textContent)).toEqual(['FIRST«one date»', 'SECOND«another date»']);
    expect(open).toHaveBeenCalledWith('test-event');
  });

  it('find a Companion by a group and by a name', async () => {
    const page: DtoLifePartPage = {
      part: {
        part: 'companions',
        groups: [{ code: 'ten', nameAr: 'TEST TEN', chapterFrom: null, chapterTo: null }],
        lives: [life('c-b', 'باء', { groups: ['ten'], hadiths: 2 }), life('c-a', 'ألف', { groups: ['ten'] }), life('c-c', 'جيم')],
      },
      hadiths: [],
      links: [],
      chapters: [],
    };
    const fixture = draw(CompanionsIndexComponent, { getPart: () => Promise.resolve(page) }, { group: 'ten' });
    const el = fixture.nativeElement as HTMLElement;
    const names = () => [...el.querySelectorAll('[data-people] b')].map((b) => b.textContent);
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(names()).toEqual(['باء', 'ألف']);
    });
    el.querySelector<HTMLButtonElement>('.groups button')!.click();
    fixture.detectChanges();
    expect(names()).toEqual(['ألف', 'باء', 'جيم']);
    const box = el.querySelector('input')!;
    box.value = 'جيم';
    box.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(names()).toEqual(['جيم']);
  });

  it('show under a group only the chapters that name its people', async () => {
    const chapter = (number: number) => ({ book: 'SIRA_IBN_HISHAM', number, title: `LIST ${number}`, opening: null });
    const page = {
      part: { part: 'companions', groups: [{ code: 'uhud', nameAr: 'TEST UHUD', chapterFrom: null, chapterTo: null }], lives: [life('c-a', 'ألف', { groups: ['uhud'] })] },
      hadiths: [],
      links: [],
      chapters: [147, 163, 260].map(chapter),
    } as unknown as DtoLifePartPage;
    const fixture = draw(CompanionsIndexComponent, { getPart: () => Promise.resolve(page) }, { group: 'uhud' });
    const el = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.textContent).toContain('LIST 163');
    });
    expect(el.textContent).not.toContain('LIST 147');
    expect(el.textContent).not.toContain('LIST 260');
  });

  it('keep the battles out of the stages of the biography, in a list of their own', async () => {
    const page: DtoLifePartPage = {
      part: {
        part: 'seerah',
        groups: [
          { code: 'year-2', nameAr: 'TEST YEAR', chapterFrom: 1, chapterTo: 2 },
          { code: 'battles', nameAr: 'TEST BATTLES', chapterFrom: null, chapterTo: null },
        ],
        lives: [life('one', 'حدث', { groups: ['year-2'] }), life('two', 'غزوة', { groups: ['year-2', 'battles'] })],
      },
      hadiths: [],
      links: [],
      chapters: [],
    };
    const fixture = draw(SeerahIndexComponent, { getPart: () => Promise.resolve(page) }, {});
    const el = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.querySelectorAll('section')).toHaveLength(1);
    });
    expect([...el.querySelectorAll('section .path h3')].map((h) => h.textContent)).toEqual(['حدث', 'غزوة']);
    expect([...el.querySelectorAll('[data-battles] a')].map((a) => a.textContent)).toEqual(['غزوة']);
    expect([...el.querySelectorAll('[data-subjects] a')].map((a) => a.getAttribute('href')?.split('/').pop())).toEqual(['prophet-day', 'shamail', 'madinah']);
  });
});
