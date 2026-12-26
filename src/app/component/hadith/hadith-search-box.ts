import { ChangeDetectionStrategy, Component, input, linkedSignal, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonComponent } from '@shared/component/general/button/button';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';

/** The hadith pages' search box: the same box for everything, for the books, for one book and for the categories. */
@Component({
  selector: 'tj-hadith-search-box',
  imports: [TranslatePipe, ButtonComponent, TextFieldComponent],
  template: `
    <form class="mt-3 flex flex-wrap gap-3" role="search" [attr.aria-label]="label()" (submit)="$event.preventDefault(); searched.emit(typed().trim())">
      <div class="design-search min-w-0 grow basis-64">
        <span class="design-hint" aria-hidden="true">{{ label() }}</span>
        <tj-text-field type="search" name="q" icon="search" [label]="label()" [placeholder]="label()" [value]="typed()" (valueChange)="typed.set($event)" />
      </div>
      <tj-button variant="filled" type="submit" class="mb-1 self-end">{{ 'common.search' | translate }}</tj-button>
    </form>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HadithSearchBoxComponent {
  /** What is searched, said in the box: «ابحث في صحيح البخاري». */
  readonly label = input.required<string>();

  /** The search in the address. */
  readonly value = input('');

  /** What was typed, when the visitor searches; empty to go back to the list. */
  readonly searched = output<string>();

  /** What is typed; the address's search until the visitor types. */
  protected readonly typed = linkedSignal(() => this.value());
}
