import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService } from '@ngx-translate/core';
import { ButtonComponent } from './button/button';
import { ChoiceComponent } from './choice/choice';
import { FileButtonComponent } from './file-button/file-button';
import { SettingsService } from '@shared/service/settings.service';
import { TextFieldComponent } from './text-field/text-field';
import { ToggleGroupComponent, ToggleOption } from './toggle-group/toggle-group';

/** A page that uses every wrapper, as the pages do. */
@Component({
  imports: [ButtonComponent, ChoiceComponent, FileButtonComponent, TextFieldComponent, ToggleGroupComponent],
  template: `
    <tj-button [selected]="on()" (pressed)="on.set(!on())">switch</tj-button>
    <tj-choice look="flex" [selected]="chosen() === 'a'" (pressed)="chosen.set('a')">card a</tj-choice>
    <tj-toggle-group [options]="options" [value]="days()" label="days" (valueChange)="days.set(+$event)" />
    <tj-text-field type="search" label="find" [value]="typed()" (valueChange)="typed.set($event)" />
    <tj-text-field type="number" label="page" min="1" max="604" [value]="number()" (valueChange)="number.set($event)" />
    <tj-file-button accept=".json" (picked)="file.set($event.name)">load</tj-file-button>
  `,
})
class PageComponent {
  readonly on = signal(false);
  readonly chosen = signal<string | null>(null);
  readonly days = signal(7);
  readonly typed = signal('');
  readonly number = signal('12');
  readonly file = signal('');
  readonly options: ToggleOption[] = [
    { value: 7, label: '٧' },
    { value: 10, label: '١٠' },
  ];
}

describe('the wrappers of shared/component/general', () => {
  async function page() {
    await TestBed.configureTestingModule({
      imports: [PageComponent],
      providers: [provideTranslateService({ fallbackLang: 'en' })],
    }).compileComponents();
    const fixture = TestBed.createComponent(PageComponent);
    await fixture.whenStable();
    return fixture;
  }

  it('tj-button switches and says whether it is on', async () => {
    const fixture = await page();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('tj-button button');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    button.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.on()).toBe(true);
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });

  it('tj-text-field writes a number with the digits of Arabic, takes either keyboard, and gives the page 0 – 9', async () => {
    const fixture = await page();
    const settings = TestBed.inject(SettingsService);
    const field = (): HTMLInputElement => fixture.nativeElement.querySelector('input[aria-label="page"]');
    settings.preferences.update((p) => ({ ...p, lang: 'en' }));
    await fixture.whenStable();
    expect([field().type, field().value]).toEqual(['number', '12']);
    settings.preferences.update((p) => ({ ...p, lang: 'ar' }));
    await fixture.whenStable();
    expect([field().type, field().value]).toEqual(['text', '١٢']);
    for (const typed of ['٢٥٥', '255']) {
      field().value = typed;
      field().dispatchEvent(new Event('input'));
      await fixture.whenStable();
      expect(fixture.componentInstance.number()).toBe('255');
      expect(field().value).toBe('٢٥٥');
    }
  });

  it('tj-choice is a real button, framed, and marks the chosen card', async () => {
    const fixture = await page();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('tj-choice button');
    expect(button.type).toBe('button');
    expect(button.classList).toContain('border-border');
    button.click();
    await fixture.whenStable();
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.classList).toContain('bg-dotsoft');
  });

  it('tj-toggle-group shows every choice and hands the chosen value on', async () => {
    const fixture = await page();
    const toggles: HTMLButtonElement[] = [...fixture.nativeElement.querySelectorAll('tj-toggle-group button')];
    expect(toggles.map((b) => b.textContent!.trim())).toEqual(['٧', '١٠']);
    toggles[1].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.days()).toBe(10);
  });

  it('tj-text-field follows every key and keeps its name for screen readers', async () => {
    const fixture = await page();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('tj-text-field input');
    expect(input.type).toBe('search');
    expect(input.getAttribute('aria-label')).toBe('find');
    input.value = 'كهف';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.componentInstance.typed()).toBe('كهف');
  });

  it('tj-file-button hands the chosen file on', async () => {
    const fixture = await page();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('tj-file-button input[type=file]');
    Object.defineProperty(input, 'files', { value: [new File(['{}'], 'settings.json')], configurable: true });
    input.dispatchEvent(new Event('change'));
    expect(fixture.componentInstance.file()).toBe('settings.json');
  });
});
