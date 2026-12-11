import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MatRipple } from '@angular/material/core';

/**
 * A pressable card or row with content of its own — a station, a recitation, a colour direction, a language, the
 * misbaha's ring — the wrapper around a native button with Angular Material's ripple (the author's rule: pages never
 * import the UI library directly). The page gives its layout in {@link look}; the frame and its chosen state come from
 * here, so every chosen card looks the same. The element itself takes no box (`display: contents`): the button sits
 * in the page's grid or flex row as if it were written there.
 */
@Component({
  selector: 'tj-choice',
  imports: [MatRipple],
  template: `
    <button
      matRipple
      type="button"
      [class]="classes()"
      [disabled]="disabled()"
      [attr.aria-pressed]="selected()"
      [attr.aria-expanded]="expanded()"
      [attr.aria-haspopup]="haspopup()"
      [attr.aria-label]="label()"
      [style.border-color]="tint()"
      [style.background-color]="tint() && selected() ? tint() + '26' : null"
      (click)="pressed.emit()"
    >
      <ng-content />
    </button>
  `,
  host: { class: 'contents' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChoiceComponent {
  /** The page's layout of the button: Tailwind utilities (display, gaps, padding, rounding, width). */
  readonly look = input('');

  /** Whether it is drawn with design 3's frame (a border and the surface); off for a row inside a list's own frame. */
  readonly framed = input(true);

  /** Whether it is the chosen one (`aria-pressed`); none for a plain action. */
  readonly selected = input<boolean | null>(null);

  /** How a chosen one is drawn: the soft dot colour, or the primary colour. */
  readonly accent = input<'dot' | 'primary'>('dot');

  /** A colour of its own (an ayah marker's): the border, and a light tint while chosen. */
  readonly tint = input<string | null>(null);

  /** For a row that opens a part below it: whether it is open (`aria-expanded`). */
  readonly expanded = input<boolean | null>(null);

  /** For a button that opens a dialog: `dialog` (`aria-haspopup`). */
  readonly haspopup = input<'dialog' | null>(null);

  /** Its name for screen readers, when the content alone says too little. */
  readonly label = input<string | null>(null);

  /** Whether it can be pressed. */
  readonly disabled = input(false);

  /** Emitted when it is pressed. */
  readonly pressed = output<void>();

  /** The button's classes: the page's layout, then the frame for its state. */
  protected readonly classes = computed(() => {
    const frame = !this.framed()
      ? ''
      : this.selected() && this.accent() === 'primary'
        ? 'border border-primary bg-primary text-onprimary'
        : this.selected()
          ? 'border border-dot bg-dotsoft'
          : 'border border-border bg-surface';
    return `relative overflow-hidden disabled:opacity-40 ${frame} ${this.look()}`;
  });
}
