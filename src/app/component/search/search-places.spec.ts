import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTanStackQuery, QueryClient } from '@tanstack/angular-query-experimental';
import { DictionaryService } from '@shared/service/integration/dictionary/dictionary.service';
import { BookService } from '@shared/service/integration/book/book.service';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { LifeService } from '@shared/service/integration/life/life.service';
import { ReciterService } from '@shared/service/integration/reciter/reciter.service';
import { TopicService } from '@shared/service/integration/topic/topic.service';
import { SearchPlacesComponent } from './search-places';

/** What the backend was asked for texts, each with what it was given. */
let asked: unknown[][] = [];

/**
 * Draws what a search finds, with made-up answers.
 *
 * @param query the words searched
 * @param books how the books answer: their number, or the status of a failure
 * @returns the component drawn
 */
async function draw(query: string, books: number | HttpErrorResponse = 0): Promise<ComponentFixture<SearchPlacesComponent>> {
  asked = [];
  const total = (place: string, n: number | HttpErrorResponse) => (...given: unknown[]) => {
    asked.push([place, ...given]);
    return typeof n === 'number' ? Promise.resolve({ total: n }) : Promise.reject(n);
  };
  TestBed.configureTestingModule({
    imports: [SearchPlacesComponent],
    providers: [
      provideHttpClient(),
      provideRouter([]),
      provideTranslateService(),
      provideTanStackQuery(new QueryClient({ defaultOptions: { queries: { retry: false } } })),
      { provide: HadithService, useValue: { searchCollections: total('hadith', 5) } },
      { provide: BookService, useValue: { search: total('books', books) } },
      { provide: DictionaryService, useValue: { search: total('dictionary', 2) } },
      { provide: LifeService, useValue: { getNames: () => Promise.resolve([{ part: 'scholars', lives: [{ code: 'one', nameAr: 'فلان الأوّل' }, { code: 'two', nameAr: 'فلان الثاني' }] }]) } },
      { provide: TopicService, useValue: { getNames: () => Promise.resolve([{ code: 'test', nameAr: 'الاول في الاختبار' }]) } },
      { provide: ReciterService, useValue: { getNames: () => Promise.resolve([{ nameAr: 'قارئ', nameEn: 'Reader' }]) } },
    ],
  });
  const fixture = TestBed.createComponent(SearchPlacesComponent);
  fixture.componentRef.setInput('query', query);
  for (let i = 0; i < 4; i++) {
    fixture.detectChanges();
    await new Promise((done) => setTimeout(done, 5));
    await fixture.whenStable();
  }
  fixture.detectChanges();
  return fixture;
}

// The links begin with the interface language, `/en`, which is cut off here.
describe('SearchPlacesComponent', () => {
  it('finds a name without its tashkeel and hamzas, with its page', async () => {
    const element = (await draw('الاول')).nativeElement as HTMLElement;
    const links = [...element.querySelectorAll('[data-names] a')].map((a) => a.getAttribute('href')?.slice(3));
    expect(links).toContain('/lives/scholars/one');
    expect(links).toContain('/topics/test');
    expect(links).not.toContain('/lives/scholars/two');
  });

  it('shows the places whose texts answer, and leaves out one that has none', async () => {
    const element = (await draw('الاول')).nativeElement as HTMLElement;
    const links = [...element.querySelectorAll('[data-places] a')].map((a) => a.getAttribute('href')?.slice(3).split('?')[0]);
    expect(links).toEqual(['/hadith', '/dictionary']);
  });

  it('asks each place for one text only, and the dictionary only for Arabic letters', async () => {
    await draw('الاول');
    expect(asked.map((a) => [a[0], a.at(-1)])).toEqual([['hadith', 1], ['books', 1], ['dictionary', 1]]);
    TestBed.resetTestingModule();
    await draw('mercy');
    expect(asked.map((a) => a[0])).toEqual(['hadith', 'books']);
  });

  it('names a place that did not answer, not one that refuses the words', async () => {
    const told = async (status: number): Promise<string> => {
      TestBed.resetTestingModule();
      const element = (await draw('الاول', new HttpErrorResponse({ status }))).nativeElement as HTMLElement;
      return element.querySelector('[data-unanswered]')!.textContent!;
    };
    expect(await told(503)).toContain('about.unreachable');
    expect(await told(400)).toBe('');
  });

  it('asks nothing for a number, which is an ayah or a surah', async () => {
    const element = (await draw('2:255')).nativeElement as HTMLElement;
    expect(asked).toEqual([]);
    expect(element.querySelector('a')).toBeNull();
  });
});
