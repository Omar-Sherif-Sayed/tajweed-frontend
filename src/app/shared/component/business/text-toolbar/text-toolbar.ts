import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, PLATFORM_ID, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { IconButtonComponent } from '@shared/component/general/icon-button/icon-button';
import { SwitchComponent } from '@shared/component/general/switch/switch';
import { TextDisplayService, TextSection } from '@shared/service/text-display.service';
import { plainText } from '@shared/utils/tashkeel';

/** The class a card carries while it alone is printed (`styles.scss`, `@media print`). */
const PRINTING = 'tj-printing';

/**
 * The tools above a religious text (the author's example, 2026-12-09): the tashkeel switch of the section (where it
 * can be hidden — `TextDisplayService.switchable`), the text
 * size, copy, share and print. Copying and sharing give the text as stored — with its tashkeel — and its source; print
 * prints the card the toolbar sits in (the nearest element with `data-print-card`).
 */
@Component({
  selector: 'tj-text-toolbar',
  imports: [TranslatePipe, SwitchComponent, IconButtonComponent],
  templateUrl: './text-toolbar.html',
  host: { class: 'flex flex-wrap items-center gap-x-3 gap-y-1 print:hidden' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TextToolbarComponent {
  /** The section the text belongs to — its tashkeel switch. */
  readonly section = input.required<TextSection>();

  /** The text, HTML or plain, as stored — for copy and share. */
  readonly text = input('');

  /** Its source (book, number, site), added under the copied or shared text. */
  readonly source = input('');

  /**
   * Which tools are shown: all; `reading` — the tashkeel and the size, once above a long list; `card` — copy, share and
   * print, on each card of that list.
   */
  readonly tools = input<'all' | 'reading' | 'card'>('all');

  /** Whether the text is written with a tashkeel: without one there is nothing to hide. */
  readonly vocalised = input(true);

  /** How the visitor reads the texts. */
  protected readonly display = inject(TextDisplayService);

  /** The translations, for the share title. */
  private readonly translate = inject(TranslateService);

  /** The page. */
  private readonly document = inject(DOCUMENT);

  /** Where the toolbar is. */
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  /** Whether this runs in the browser. */
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** Whether this section shows the tashkeel. */
  protected readonly shown = computed(() => this.display.shown(this.section()));

  /** A short note after copying: `copied`, `failed`, or none. */
  protected readonly note = signal<'copied' | 'failed' | null>(null);

  /** The text with its source, as copied and shared. */
  private payload(): string {
    const source = this.source().trim();
    return plainText(this.text()) + (source ? '\n\n' + source : '');
  }

  /** Copies the text and its source. */
  protected async copy(): Promise<void> {
    try {
      await this.document.defaultView?.navigator.clipboard.writeText(this.payload());
      this.flash('copied');
    } catch {
      this.flash('failed');
    }
  }

  /** Shares the text through the device's share sheet, or copies it where there is none. */
  protected async share(): Promise<void> {
    const nav = this.document.defaultView?.navigator;
    if (nav?.share) {
      try {
        await nav.share({ title: this.translate.instant('app.name'), text: this.payload() });
      } catch {
        // The visitor closed the share sheet: nothing to do.
      }
      return;
    }
    await this.copy();
  }

  /** Prints the card the toolbar sits in, alone. */
  protected print(): void {
    if (!this.browser) {
      return;
    }
    const card = this.host.nativeElement.closest<HTMLElement>('[data-print-card]');
    const view = this.document.defaultView;
    if (!card || !view) {
      return;
    }
    card.classList.add(PRINTING);
    this.document.body.classList.add(PRINTING);
    const done = (): void => {
      card.classList.remove(PRINTING);
      this.document.body.classList.remove(PRINTING);
      view.removeEventListener('afterprint', done);
    };
    view.addEventListener('afterprint', done);
    view.print();
  }

  /**
   * Shows a short note for two seconds.
   *
   * @param note the note
   */
  private flash(note: 'copied' | 'failed'): void {
    this.note.set(note);
    setTimeout(() => this.note.set(null), 2000);
  }
}
