import { provideHttpClient } from '@angular/common/http';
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

/** How many times the backend was asked for texts. */
let asked = 0;

/**
 * Draws what a search finds, with made-up answers.
 *
 * @param query the words searched
 * @returns the component drawn
 */
async function draw(query: string): Promise<ComponentFixture<SearchPlacesComponent>> {
  asked = 0;
  const total = (n: number) => () => {
    asked++;
    return Promise.resolve({ total: n });
  };
  TestBed.configureTestingModule({
    imports: [SearchPlacesComponent],
    providers: [
      provideHttpClient(),
      provideRouter([]),
      provideTranslateService(),
      provideTanStackQuery(new QueryClient()),
      { provide: HadithService, useValue: { searchCollections: total(5) } },
      { provide: BookService, useValue: { search: total(0) } },
      { provide: DictionaryService, useValue: { search: total(2) } },
      { provide: LifeService, useValue: { getLives: () => Promise.resolve({ parts: [{ part: 'scholars', lives: [{ code: 'one', nameAr: 'فلان الأوّل' }, { code: 'two', nameAr: 'فلان الثاني' }] }] }) } },
      { provide: TopicService, useValue: { getTopics: () => Promise.resolve({ groups: [{ topics: [{ code: 'test', nameAr: 'الاول في الاختبار' }] }] }) } },
      { provide: ReciterService, useValue: { getReciters: () => Promise.resolve([{ nameAr: 'قارئ', nameEn: 'Reader' }]) } },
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

  it('asks nothing for a number, which is an ayah or a surah', async () => {
    const element = (await draw('2:255')).nativeElement as HTMLElement;
    expect(asked).toBe(0);
    expect(element.querySelector('a')).toBeNull();
  });
});
