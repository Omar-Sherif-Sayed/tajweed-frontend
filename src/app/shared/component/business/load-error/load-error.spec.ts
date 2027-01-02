import { HttpErrorResponse } from '@angular/common/http';
import { signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTanStackQuery, QueryClient } from '@tanstack/angular-query-experimental';
import { HifzComponent } from '@component/hifz/hifz';
import { HomeComponent } from '@component/home/home';
import { IslamicDaysComponent } from '@component/islamic-days/islamic-days';
import { KidsComponent } from '@component/kids/kids';
import { NotesComponent } from '@component/notes/notes';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { QuranService } from '@shared/service/integration/quran/quran.service';
import { ReciterService } from '@shared/service/integration/reciter/reciter.service';
import { StudyService } from '@shared/service/study.service';
import { AskedRequest, LoadErrorComponent } from './load-error';

/**
 * Lets the requests end and draws the page again.
 *
 * @param fixture the page
 */
async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  await new Promise((done) => setTimeout(done, 20));
  fixture.detectChanges();
}

/**
 * Draws a page.
 *
 * @param page the page
 * @param answers whether the backend answers
 * @returns the page, drawn after its requests ended
 */
async function draw<T>(page: Type<T>, answers: boolean): Promise<ComponentFixture<T>> {
  const reply = <V>(value: V) => () => (answers ? Promise.resolve(value) : Promise.reject(new Error('TEST')));
  TestBed.configureTestingModule({
    imports: [page],
    providers: [
      provideRouter([]),
      provideTranslateService(),
      provideTanStackQuery(new QueryClient({ defaultOptions: { queries: { retry: false } } })),
      { provide: QuranService, useValue: { getSurahs: reply([]), getJuzs: reply([]), getSurahAyahs: reply({ ayahs: [], textSource: {} }) } },
      { provide: ReciterService, useValue: { getReciters: reply([]) } },
      { provide: HadithService, useValue: { getCategories: reply({ categories: [], credit: {} }) } },
    ],
  });
  const fixture = TestBed.createComponent(page);
  fixture.detectChanges();
  await settle(fixture);
  return fixture;
}

describe('LoadErrorComponent', () => {
  it('says nothing while all is well; asks again only for what failed, and goes when the answer comes', async () => {
    const failed = signal(true);
    let answer = (): void => undefined;
    const broken: AskedRequest = { isLoadingError: failed, refetch: vi.fn(() => new Promise<void>((done) => (answer = done))) };
    const fine: AskedRequest = { isLoadingError: () => false, refetch: vi.fn(() => Promise.resolve()) };
    TestBed.configureTestingModule({ imports: [LoadErrorComponent], providers: [provideTranslateService()] });
    const fixture = TestBed.createComponent(LoadErrorComponent);
    const el = fixture.nativeElement as HTMLElement;
    fixture.componentRef.setInput('requests', [fine]);
    fixture.detectChanges();
    expect(el.textContent).toBe('');

    fixture.componentRef.setInput('requests', [fine, broken]);
    fixture.detectChanges();
    expect(el.querySelector('[role="status"]')!.textContent).toBe('about.unreachable');
    el.querySelector('button')!.click();
    // The request goes back to «asking», as TanStack Query does: the message stays and says so.
    failed.set(false);
    fixture.detectChanges();
    expect(el.querySelector('[role="status"]')!.textContent).toBe('common.loading');
    expect(el.querySelector('button')!.disabled).toBe(true);
    expect(fine.refetch).not.toHaveBeenCalled();
    answer();
    await settle(fixture);
    expect(el.textContent).toBe('');
  });

  it('offers nothing to try again for what does not exist, and does for what may come', () => {
    TestBed.configureTestingModule({ imports: [LoadErrorComponent], providers: [provideTranslateService()] });
    const fixture = TestBed.createComponent(LoadErrorComponent);
    const el = fixture.nativeElement as HTMLElement;
    const failed = (status: number): AskedRequest => ({
      isLoadingError: () => true,
      refetch: () => Promise.resolve(),
      error: () => new HttpErrorResponse({ status }),
    });
    fixture.componentRef.setInput('requests', [failed(404)]);
    fixture.detectChanges();
    expect(el.textContent).toBe('search.noResults');
    expect(el.querySelector('button')).toBeNull();
    fixture.componentRef.setInput('requests', [failed(503)]);
    fixture.componentRef.setInput('message', 'TEST');
    fixture.detectChanges();
    expect(el.querySelector('[role="status"]')!.textContent).toBe('TEST');
    fixture.componentRef.setInput('message', 'about.unreachable');
    for (const requests of [[failed(0)], [failed(503)], [failed(404), failed(500)]]) {
      fixture.componentRef.setInput('requests', requests);
      fixture.detectChanges();
      expect(el.querySelector('[role="status"]')!.textContent).toBe('about.unreachable');
      expect(el.querySelector('button')).not.toBeNull();
    }
  });

  const pages: readonly [string, Type<unknown>][] = [
    ['home', HomeComponent],
    ['hifz', HifzComponent],
    ['islamic days', IslamicDaysComponent],
    ['kids', KidsComponent],
  ];
  for (const [name, page] of pages) {
    it(`the page «${name}» says that an answer did not come, and only then`, async () => {
      expect((await draw(page, false)).nativeElement.textContent).toContain('about.unreachable');
      TestBed.resetTestingModule();
      expect((await draw(page, true)).nativeElement.textContent).not.toContain('about.unreachable');
    });
  }

  it('the notes say it when there is a note whose surah has no name, not over an empty list', async () => {
    const empty = await draw(NotesComponent, false);
    expect(empty.nativeElement.textContent).not.toContain('about.unreachable');
    TestBed.inject(StudyService).saveNote(2, 255, 'TEST NOTE');
    await settle(empty);
    expect(empty.nativeElement.textContent).toContain('about.unreachable');
    expect(empty.nativeElement.textContent).toContain('TEST NOTE');
    TestBed.inject(StudyService).saveNote(2, 255, '');
  });
});
