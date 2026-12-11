import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';

/**
 * The application's button — the one wrapper around Angular Material's button (the author's rule: pages never import
 * the UI library directly, so it can be replaced without touching them; 2026-12-11: «خلي كله في ال wrappers»). One
 * `<button>` with one content slot: the look is bound, never chosen by two templates (only one of them would receive
 * the projected content). A button that switches something on and off passes {@link selected}: it is then announced as
 * pressed and drawn tonal while on.
 */
@Component({
  selector: 'tj-button',
  imports: [MatButtonModule],
  template: `
    <button
      [matButton]="look()"
      [type]="type()"
      [disabled]="disabled()"
      [class.w-full]="full()"
      [attr.aria-pressed]="selected()"
      [attr.aria-expanded]="expanded()"
      [attr.aria-haspopup]="haspopup()"
      [attr.aria-label]="label()"
      (click)="pressed.emit()"
    >
      <ng-content />
    </button>
  `,
  host: { '[class.block]': 'full()', '[class.inline-block]': '!full()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonComponent {
  /** `filled` for the main action of a screen, `outlined` for the others, `text` for a quiet one. */
  readonly variant = input<'filled' | 'outlined' | 'text'>('outlined');

  /** The HTML button type. */
  readonly type = input<'button' | 'submit'>('button');

  /** Whether it can be pressed. */
  readonly disabled = input(false);

  /** Whether it takes the whole width of its place. */
  readonly full = input(false);

  /** For a button that switches something: whether it is on (`aria-pressed`); none for an ordinary button. */
  readonly selected = input<boolean | null>(null);

  /** For a button that opens a part of the page: whether it is open (`aria-expanded`). */
  readonly expanded = input<boolean | null>(null);

  /** For a button that opens a dialog or a list: its kind (`aria-haspopup`). */
  readonly haspopup = input<'dialog' | 'listbox' | null>(null);

  /** Its name for screen readers, when its text alone says too little. */
  readonly label = input<string | null>(null);

  /** Emitted when it is pressed. */
  readonly pressed = output<void>();

  /** Material's appearance: tonal while a switching button is on. */
  protected readonly look = computed(() => (this.selected() ? 'tonal' : this.variant()));
}
