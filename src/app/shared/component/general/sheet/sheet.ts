import { afterNextRender, ChangeDetectionStrategy, Component, ElementRef, input, output, viewChild } from '@angular/core';
import { IconButtonComponent } from '../icon-button/icon-button';

/**
 * A window over the page with a title and content of the page's own: in the middle of a wide screen, at the bottom of
 * a phone. The browser's own `<dialog>`: it keeps the keyboard inside, closes with Escape and gives the focus back to
 * the button that opened it. Its title has the focus first, so that it is read, and the closing button stays quiet. The page draws it while it is open and takes it away when {@link closed} is emitted.
 */
@Component({
  selector: 'tj-sheet',
  imports: [IconButtonComponent],
  template: `
    <dialog
      #dialog
      aria-labelledby="sheet-title"
      class="m-auto flex max-h-[85dvh] w-full max-w-xl flex-col rounded-3xl border border-border bg-surface text-ink backdrop:bg-black/40 max-sm:mb-0 max-sm:max-w-full max-sm:rounded-b-none"
      (close)="closed.emit()"
    >
      <header class="flex items-center gap-2 px-5 pt-4 pb-2">
        <h2 id="sheet-title" class="design-name flex-1 outline-none" tabindex="-1" autofocus>{{ heading() }}</h2>
        <tj-icon-button [label]="closeLabel()" [hint]="false" (pressed)="close()"><span class="text-sm leading-none text-muted" aria-hidden="true">✕</span></tj-icon-button>
      </header>
      <div class="min-h-0 overflow-y-auto px-5 pb-6"><ng-content /></div>
    </dialog>
  `,
  host: { class: 'contents', '(click)': 'outside($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SheetComponent {
  /** Its title. */
  readonly heading = input.required<string>();

  /** What its closing button does, for screen readers and the tooltip. */
  readonly closeLabel = input.required<string>();

  /** Emitted when it is closed: by its button, Escape or a press outside it. */
  readonly closed = output<void>();

  /** The browser's dialog. */
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  /** Opens it once it is drawn. */
  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  /** Closes it; the focus goes back to where it was. */
  close(): void {
    this.dialog().nativeElement.close();
  }

  /**
   * Closes it when the press is outside: on the dialog itself, not on what it holds.
   *
   * @param event the press
   */
  protected outside(event: Event): void {
    if (event.target === this.dialog().nativeElement) {
      this.close();
    }
  }
}
