import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { TranslatePipe } from '@ngx-translate/core';

/** One choice of a {@link ToggleGroupComponent}. */
export interface ToggleOption {
  /** What is chosen. */
  readonly value: string | number;
  /** What is shown, already translated — or nothing when {@link key} is given. */
  readonly label: string;
  /** A text key to translate in place of {@link label}. */
  readonly key?: string;
}

/**
 * A row of choices of which one is on — the wrapper around Angular Material's button-toggle group (the author's rule:
 * pages never import the UI library directly). For a few short choices seen at once (the days of a khatma, the
 * misbaha's count, the Hijri adjustment); a long list is a {@link SelectComponent}. Keyboard and screen readers come
 * from Material; the colours from design 3 (`styles.scss`).
 */
@Component({
  selector: 'tj-toggle-group',
  imports: [MatButtonToggleModule, TranslatePipe],
  template: `
    <mat-button-toggle-group
      hideSingleSelectionIndicator
      [value]="value()"
      [attr.aria-label]="label()"
      (change)="valueChange.emit($event.value)"
    >
      @for (o of options(); track o.value) {
        <mat-button-toggle [value]="o.value">{{ o.key ? (o.key | translate) : o.label }}</mat-button-toggle>
      }
    </mat-button-toggle-group>
  `,
  host: { class: 'inline-flex max-w-full overflow-x-auto' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToggleGroupComponent {
  /** The choices, in order. */
  readonly options = input.required<readonly ToggleOption[]>();

  /** The chosen value. */
  readonly value = input.required<string | number | null>();

  /** What the choices are about, for screen readers. */
  readonly label = input<string | null>(null);

  /** Emitted with the value the visitor chooses. */
  readonly valueChange = output<string | number>();
}
