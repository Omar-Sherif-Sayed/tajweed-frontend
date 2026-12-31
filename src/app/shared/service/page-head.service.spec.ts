import { HttpErrorResponse } from '@angular/common/http';
import { Component, RESPONSE_INIT, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import { describePage, PageHead } from './page-head.service';

/** What the content of the tested page came to. */
const error = signal<unknown>(null);

@Component({ selector: 'tj-surah-page', template: '' })
class SurahPageComponent {
  constructor() {
    describePage({ name: () => (error() ? null : ' Al-Baqara\n '), error });
  }
}

@Component({ selector: 'tj-plain-page', template: '' })
class PlainPageComponent {}

@Component({ selector: 'tj-missing-page', template: '' })
class MissingPageComponent {
  constructor() {
    describePage({ missing: true });
  }
}

describe('PageHead', () => {
  const response: ResponseInit = {};
  const description = (): string | null => document.head.querySelector('meta[name="description"]')!.getAttribute('content');
  const canonical = (): string | undefined => document.head.querySelector('link[rel="canonical"]')?.getAttribute('href')?.replace(/^\w+:\/\/[^/]+/, '');
  const languages = (): number => document.head.querySelectorAll('link[hreflang]').length;

  beforeEach(() => {
    error.set(null);
    delete response.status;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'en/quran/2', component: SurahPageComponent },
          { path: 'en/nothing', component: MissingPageComponent },
          { path: '**', component: PlainPageComponent },
        ]),
        provideTranslateService(),
        { provide: RESPONSE_INIT, useValue: response },
      ],
    });
    const translate = TestBed.inject(TranslateService);
    translate.setTranslation('en', {
      app: { name: 'Tajweed', tagline: 'The Quran' },
      feature: { f2: 'Mushaf', f20: 'Prophets' },
      guide: { f2: 'Read by [feature.f2].\nA step.', f20: 'The prophets.' },
      notFound: { title: 'Nothing here' },
    });
    translate.use('en');
    TestBed.inject(PageHead);
  });

  it('names the page, its section and the application, and describes it in the guide’s words', async () => {
    await RouterTestingHarness.create('/en/quran/2?ayah=255');
    TestBed.tick();
    expect(document.title).toBe('Al-Baqara - Mushaf - Tajweed');
    expect(description()).toBe('Al-Baqara - Read by Mushaf.');
    expect(canonical()).toBe('/en/quran/2');
    expect(languages()).toBe(23);
    expect(response.status).toBeUndefined();
  });

  it('lets the name go with its page, and finds the longest section', async () => {
    const harness = await RouterTestingHarness.create('/en/quran/2');
    await harness.navigateByUrl('/en/lives/prophets');
    TestBed.tick();
    expect(document.title).toBe('Prophets - Tajweed');
    await harness.navigateByUrl('/en');
    TestBed.tick();
    expect(document.title).toBe('Tajweed - The Quran');
  });

  it('keeps the book that an address chooses, in every language', async () => {
    await RouterTestingHarness.create('/en/adhkar/1?list=nawawi&at=3');
    TestBed.tick();
    expect(canonical()).toBe('/en/adhkar/1?list=nawawi');
    expect(document.head.querySelector('link[hreflang="ur"]')!.getAttribute('href')).toMatch(/\/ur\/adhkar\/1\?list=nawawi$/);
  });

  it('answers 404 for what does not exist and 503 for what could not be read, and offers neither to a search engine', async () => {
    error.set(new HttpErrorResponse({ status: 404 }));
    await RouterTestingHarness.create('/en/quran/2');
    TestBed.tick();
    expect(response.status).toBe(404);
    expect(document.title).toBe('Nothing here - Tajweed');
    expect(canonical()).toBeUndefined();
    expect(languages()).toBe(0);
    error.set(new HttpErrorResponse({ status: 0 }));
    TestBed.tick();
    expect(response.status).toBe(503);
  });

  it('answers 404 for the page of an unknown address', async () => {
    await RouterTestingHarness.create('/en/nothing');
    TestBed.tick();
    expect(response.status).toBe(404);
  });
});
