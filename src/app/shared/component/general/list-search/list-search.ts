import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { TextFieldComponent } from '../text-field/text-field';

/** The search box over a list that is already on the page: what is typed filters it at once. The page compares with `matchesSearch`. */
@Component({
  selector: 'tj-list-search',
  imports: [TextFieldComponent],
  template: `<tj-text-field type="search" icon="search" [label]="label()" [placeholder]="label()" [value]="query()" (valueChange)="query.set($event)" />`,
  host: { class: 'mt-4 block max-w-xl' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ListSearchComponent {
  /** What is searched, said in the box. */
  readonly label = input.required<string>();

  /** What is typed. */
  readonly query = model('');
}
