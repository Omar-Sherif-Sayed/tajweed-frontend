import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';

/**
 * A button that opens the device's file chooser — the wrapper around Angular Material's button and a hidden file field
 * (the author's rule: pages never import the UI library directly). The file never leaves the visitor's device: it is
 * handed to the page, which reads it there.
 */
@Component({
  selector: 'tj-file-button',
  imports: [MatButtonModule],
  template: `
    <button matButton="outlined" type="button" (click)="file.click()"><ng-content /></button>
    <input #file type="file" class="sr-only" tabindex="-1" aria-hidden="true" [accept]="accept()" (change)="pick(file)" />
  `,
  host: { class: 'inline-block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FileButtonComponent {
  /** The kinds of file offered, e.g. `application/json,.json`. */
  readonly accept = input('');

  /** Emitted with the file the visitor chooses. */
  readonly picked = output<File>();

  /**
   * Hands the chosen file on, then empties the field so the same file can be chosen again.
   *
   * @param field the hidden file field
   */
  protected pick(field: HTMLInputElement): void {
    const chosen = field.files?.[0];
    field.value = '';
    if (chosen) {
      this.picked.emit(chosen);
    }
  }
}
