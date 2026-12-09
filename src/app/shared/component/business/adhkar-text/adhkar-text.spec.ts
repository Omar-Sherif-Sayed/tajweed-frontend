import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { DtoAdhkarText } from '@shared/schema/response/adhkar';
import { AdhkarTextComponent } from './adhkar-text';

/** A dhikr's words with their tashkeel (placeholder letters, not the book's). */
const WORDS = 'بِسْمِ';

/**
 * A body with the backend's flag.
 *
 * @param quranWording the flag, or `undefined` for a backend older than it
 * @returns the body
 */
function body(quranWording?: boolean): DtoAdhkarText {
  return { text: WORDS, footnotes: [{ mark: '1:1', text: WORDS }], quran: [], quranWording };
}

describe('AdhkarTextComponent', () => {
  let fixture: ComponentFixture<AdhkarTextComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdhkarTextComponent],
      providers: [provideTranslateService({ fallbackLang: 'en' })],
    }).compileComponents();
    fixture = TestBed.createComponent(AdhkarTextComponent);
  });

  /**
   * Draws a body with the tashkeel hidden.
   *
   * @param b the body
   * @returns the text and the footnote as drawn, and whether the «kept» note shows
   */
  async function hidden(b: DtoAdhkarText): Promise<{ text: string; note: string; kept: boolean }> {
    fixture.componentRef.setInput('body', b);
    fixture.componentRef.setInput('tashkeel', false);
    await fixture.whenStable();
    const el: HTMLElement = fixture.nativeElement;
    return {
      text: el.querySelector('p span')!.textContent!.trim(),
      note: el.querySelector('ol li')!.textContent!.trim(),
      kept: el.querySelector('p.text-xs') !== null,
    };
  }

  it('hides the tashkeel of a text the backend did not flag', async () => {
    const r = await hidden(body(false));
    expect(r.text).toBe('بسم');
    expect(r.note).toContain('بسم');
    expect(r.kept).toBe(false);
  });

  it('keeps the tashkeel of a text that holds words of the Quran, and says why', async () => {
    const r = await hidden(body(true));
    expect(r.text).toBe(WORDS);
    expect(r.note).toContain(WORDS);
    expect(r.kept).toBe(true);
  });

  it('keeps the tashkeel when the backend is older than the flag', async () => {
    expect((await hidden(body())).text).toBe(WORDS);
  });
});
