import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatSlideToggle } from '@angular/material/slide-toggle';

/**
 * An on / off switch with its label — the wrapper around Angular Material's slide toggle (the author's rule: pages
 * never import the UI library directly). Keyboard, screen readers and right-to-left come from Material; the colours
 * from design 3 (`styles.scss`).
 */
@Component({
  selector: 'tj-switch',
  imports: [MatSlideToggle],
  template: `<mat-slide-toggle [checked]="checked()" (change)="changed.emit($event.checked)">{{ label() }}</mat-slide-toggle>`,
  host: { class: 'inline-flex' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SwitchComponent {
  /** Whether it is on. */
  readonly checked = input.required<boolean>();

  /** The label beside it. */
  readonly label = input.required<string>();

  /** Emitted with the new state when the visitor switches it. */
  readonly changed = output<boolean>();
}
