import { afterNextRender, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, output, viewChild } from '@angular/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { SettingsService } from '@shared/service/settings.service';
import { localDigits, plainNumber } from '@shared/utils/digits';
import { IconComponent } from '../icon/icon';

/**
 * A text, number or search field, or a few lines of text — the wrapper around Angular Material's form field and input
 * (the author's rule: pages never import the UI library directly). The page writes the field's visible label beside
 * it as before; {@link label} is its name for screen readers. {@link valueChange} follows every key; {@link committed}
 * comes when the visitor leaves the field or presses Enter in a number field.
 *
 * In Arabic a number field shows and takes «١٢٣» (the author, 2026-12-25). The browser's own number field writes 0 – 9 only
 * and refuses the digits of an Arabic keyboard, so there it is a text field; the page still receives 0 – 9.
 *
 * What a visitor types in the server's page before the application has started is kept.
 */
@Component({
  selector: 'tj-text-field',
  imports: [MatFormFieldModule, MatInputModule, IconComponent],
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic" class="w-full">
      @if (icon(); as name) {
        <tj-icon matPrefix [name]="name" class="ms-3 size-5 text-muted" />
      }
      @if (rows()) {
        <textarea
          #field
          matInput
          [rows]="rows()"
          [placeholder]="placeholder()"
          [value]="value()"
          [attr.aria-label]="label()"
          (input)="valueChange.emit(read($event))"
          (change)="committed.emit(read($event))"
        ></textarea>
      } @else {
        <input
          #field
          matInput
          [type]="arabicNumber() ? 'text' : type()"
          [placeholder]="placeholder()"
          [value]="shown()"
          [id]="fieldId() ?? ''"
          [attr.name]="name()"
          [attr.min]="min()"
          [attr.max]="max()"
          [attr.step]="step()"
          [attr.inputmode]="inputmode()"
          [attr.dir]="dir()"
          [attr.autocomplete]="autocomplete()"
          [attr.aria-label]="label()"
          (input)="valueChange.emit(read($event))"
          (change)="committed.emit(read($event))"
        />
      }
    </mat-form-field>
  `,
  // `dir` belongs to the writing inside: left on the host it breaks the frame's corners in a right-to-left page.
  host: { class: 'block', '[attr.dir]': 'null' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TextFieldComponent {
  /** The kind of field. */
  readonly type = input<'text' | 'search' | 'number'>('text');

  /** For a field of several lines: how many are shown; none for one line. */
  readonly rows = input<number | null>(null);

  /** The value shown. */
  readonly value = input<string | number | null>('');

  /** Its name for screen readers. */
  readonly label = input<string | null>(null);

  /** The hint shown while it is empty. */
  readonly placeholder = input('');

  /** One of design 3's icons at its start (e.g. `search`). */
  readonly icon = input<string | null>(null);

  /** The id, for a `<label for>` written beside it. */
  readonly fieldId = input<string | null>(null);

  /** The name, for a form. */
  readonly name = input<string | null>(null);

  /** The least number a number field takes. */
  readonly min = input<number | string | null>(null);

  /** The greatest number a number field takes. */
  readonly max = input<number | string | null>(null);

  /** The step of a number field (`any` for decimals). */
  readonly step = input<string | null>(null);

  /** The phone keyboard to show (`numeric`, `decimal`). */
  readonly inputmode = input<'numeric' | 'decimal' | null>(null);

  /** The writing direction, e.g. `ltr` for a coordinate in a right-to-left page. */
  readonly dir = input<'ltr' | 'rtl' | null>(null);

  /** The browser's autocomplete, e.g. `off`. */
  readonly autocomplete = input<string | null>(null);

  /** Emitted with the text after every key. */
  readonly valueChange = output<string>();

  /** Emitted with the text when the visitor is done with it. */
  readonly committed = output<string>();

  /** The native field, for {@link focus}. */
  private readonly field = viewChild<ElementRef<HTMLInputElement | HTMLTextAreaElement>>('field');

  /** The interface language, for the digits. */
  private readonly settings = inject(SettingsService);

  /** Whether this is a number field of the Arabic interface. */
  protected readonly arabicNumber = computed(() => this.type() === 'number' && this.settings.preferences().lang === 'ar');

  /** The value in the digits of the interface. */
  protected readonly shown = computed(() => (this.arabicNumber() ? localDigits(String(this.value() ?? ''), 'ar') : this.value()));

  /** The host, which holds the server's field when the application starts on it. */
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Keeps what was typed before the application started: the first drawing would put the empty value back. */
  constructor() {
    const early = this.host.nativeElement.querySelector?.<HTMLInputElement | HTMLTextAreaElement>('input, textarea');
    if (!early) {
      return;
    }
    const typed = early.value === early.defaultValue ? '' : early.value;
    afterNextRender(() => {
      const field = this.field()?.nativeElement;
      if (typed && field && !field.value) {
        field.value = typed;
        field.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
  }

  /** Puts the keyboard's focus in the field (a search box opened by the visitor). */
  focus(): void {
    this.field()?.nativeElement.focus();
  }

  /**
   * The field's text. An Arabic number is written again with «١٢٣» where the caret stands, and read with 0 – 9.
   *
   * @param event the field's input or change event
   * @returns its value
   */
  protected read(event: Event): string {
    const field = event.target as HTMLInputElement | HTMLTextAreaElement;
    if (!this.arabicNumber()) {
      return field.value;
    }
    const number = plainNumber(field.value);
    const caret = plainNumber(field.value.slice(0, field.selectionStart ?? field.value.length)).length;
    field.value = localDigits(number, 'ar');
    field.setSelectionRange(caret, caret);
    field.setCustomValidity(this.outOfRange(number));
    return number;
  }

  /**
   * The browser's own words for a number outside {@link min} and {@link max}, as its number field says them.
   *
   * @param number the number, with 0 – 9
   * @returns the message; empty when the number is accepted
   */
  private outOfRange(number: string): string {
    const probe = document.createElement('input');
    probe.type = 'number';
    probe.min = String(this.min() ?? '');
    probe.max = String(this.max() ?? '');
    probe.step = this.step() ?? (this.inputmode() === 'decimal' ? 'any' : '1');
    probe.value = number;
    return probe.validationMessage;
  }
}
