import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { provideTanStackQuery, QueryClient } from '@tanstack/angular-query-experimental';
import { DtoHadithExplanations } from '@shared/schema/response/hadith';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { HadithExplanationsComponent } from './hadith-explanations';

/** Two made-up books: a short one, and a long one with a passage on the hadith and one on its chapter. */
const TWO: DtoHadithExplanations = {
  explanations: [
    { code: 'HADEETHENC', title: 'TEST ENCYCLOPEDIA', author: null, authorDied: null, edition: null, language: 'ar', sourceUrl: 'https://example.test/ar/1', passages: [{ number: null, volume: null, page: null, text: 'TEST SHORT' }] },
    {
      code: 'TEST_BOOK',
      title: 'TEST BOOK',
      author: 'TEST AUTHOR',
      authorDied: 700,
      edition: 'TEST EDITION',
      language: 'ar',
      sourceUrl: 'https://example.test/book',
      passages: [
        { number: 1, volume: 2, page: 30, text: 'TEST LONG '.repeat(100) },
        { number: null, volume: 2, page: 29, text: 'TEST ON THE CHAPTER' },
      ],
    },
  ],
};

/**
 * Draws the explanations of a made-up hadith.
 *
 * @param getExplanations what the backend answers
 * @returns its element, and a way to press a button by its text and wait
 */
function draw(getExplanations: () => Promise<DtoHadithExplanations>): { el: HTMLElement; press: (text: string) => Promise<void> } {
  TestBed.configureTestingModule({
    imports: [HadithExplanationsComponent],
    providers: [provideTranslateService(), provideTanStackQuery(new QueryClient({ defaultOptions: { queries: { retry: false } } })), { provide: HadithService, useValue: { getExplanations } }],
  });
  const fixture = TestBed.createComponent(HadithExplanationsComponent);
  fixture.componentRef.setInput('key', 7);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return {
    el,
    press: async (text) => {
      [...el.querySelectorAll('button')].find((b) => b.textContent!.includes(text))!.click();
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((done) => setTimeout(done, 20));
      fixture.detectChanges();
    },
  };
}

describe('HadithExplanationsComponent', () => {
  it('is closed and asks for nothing until it is opened; then shows each book with its author and pages', async () => {
    const ask = vi.fn(() => Promise.resolve(TWO));
    const { el, press } = draw(ask);
    expect(ask).not.toHaveBeenCalled();
    expect(el.querySelector('button')!.getAttribute('aria-expanded')).toBe('false');
    await press('hadith.explanation');
    expect(ask).toHaveBeenCalledWith(7);
    const books = [...el.querySelectorAll('section')];
    expect(books.map((b) => b.querySelector('bdi')!.textContent)).toEqual(['TEST ENCYCLOPEDIA', 'TEST BOOK']);
    expect(books[0].textContent).toContain('TEST SHORT');
    expect(books[0].textContent).toContain('example.test');
    expect(books[0].querySelector('.place')).toBeNull();
    expect(books[1].textContent).toContain('TEST AUTHOR');
    expect(books[1].querySelectorAll('.place').length).toBe(2);
    expect(books[1].textContent).toContain('book.onShamela');
    await press('hadith.explanation');
    expect(el.querySelector('section')).toBeNull();
  });

  it('opens a long book with its first lines, and shows it whole when asked', async () => {
    const { el, press } = draw(() => Promise.resolve(TWO));
    await press('hadith.explanation');
    expect(el.querySelectorAll('.folded').length).toBe(1);
    await press('topics.readAll');
    expect(el.querySelector('.folded')).toBeNull();
    expect(el.textContent).not.toContain('topics.readAll');
  });

  it('says so when the backend does not answer', async () => {
    const { el, press } = draw(() => Promise.reject(new Error('TEST')));
    await press('hadith.explanation');
    expect(el.textContent).toContain('about.unreachable');
  });
});
