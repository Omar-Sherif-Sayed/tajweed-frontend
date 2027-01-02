import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatTooltip } from '@angular/material/tooltip';
import { IconComponent } from '../icon/icon';

/**
 * A round button with one of design 3's icons — the wrapper around Angular Material's icon button. Its name is read by
 * screen readers (`aria-label`) and shown as a tooltip, since the icon alone says nothing to them.
 */
@Component({
  selector: 'tj-icon-button',
  imports: [MatIconButton, MatTooltip, IconComponent],
  template: `
    <button matIconButton type="button" [attr.aria-label]="label()" [matTooltip]="label()" [matTooltipDisabled]="!hint()" [disabled]="disabled()" (click)="pressed.emit()">
      @if (icon(); as name) {
        <tj-icon [name]="name" />
      } @else {
        <ng-content />
      }
    </button>
  `,
  host: { class: 'inline-flex' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconButtonComponent {
  /** The icon's name, or none to show the projected content (a letter, say). */
  readonly icon = input<string | null>(null);

  /** What the button does, for screen readers and the tooltip. */
  readonly label = input.required<string>();

  /**
   * Whether its name is shown beside it. Off for the ✕ of a window, which needs no word: while a tooltip is open it takes the first
   * Escape for itself, and the window would stay open.
   */
  readonly hint = input(true);

  /** Whether it can be pressed. */
  readonly disabled = input(false);

  /** Emitted when it is pressed. */
  readonly pressed = output<void>();
}
