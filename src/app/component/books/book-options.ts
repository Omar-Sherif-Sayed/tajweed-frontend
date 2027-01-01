import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonComponent } from '@shared/component/general/button/button';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';

/** A book to choose. */
export interface BookOption {
  /** Its name in the address (`?list=`): empty for the section's own choice. */
  readonly list: string;
  /** Its title in Arabic, or empty for every book. */
  readonly title: string;
  /** Its texts that answer the search, or `null` without a search. */
  readonly found: number | null;
}

/** The books of a section to choose from, one or all, each with what the search found in it. */
@Component({
  host: { class: 'mt-3 flex flex-wrap gap-2', role: 'group' },
  selector: 'tj-book-options',
  imports: [TranslatePipe, ButtonComponent],
  template: `@for (o of options(); track o.list) {
    <tj-button [selected]="chosen() === o.list" (pressed)="choose.emit(o.list)">
      @if (o.title) {
        <bdi lang="ar">{{ o.title }}</bdi>
      } @else {
        {{ 'dictionary.allBooks' | translate }}
      }
      @if (o.found !== null) {
        <span class="ms-1 text-sm">({{ num(o.found) }})</span>
      }
    </tj-button>
  }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookOptionsComponent {
  /** The books. */
  readonly options = input.required<readonly BookOption[]>();

  /** The name of the one chosen. */
  readonly chosen = input.required<string>();

  /** The visitor's choice: the book's name. */
  readonly choose = output<string>();

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  private readonly lang = computed(() => this.settings.preferences().lang);

  /**
   * A number in the interface language.
   *
   * @param n the number
   * @returns the number, formatted
   */
  protected num(n: number): string {
    return localNumber(n, this.lang());
  }
}
