import { ChangeDetectionStrategy, Component, computed, inject, input, output, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonComponent } from '@shared/component/general/button/button';
import { SheetComponent } from '@shared/component/general/sheet/sheet';
import { LoadMode, OpenedFile, SettingsFileService } from '@shared/service/settings-file.service';
import { SettingsService } from '@shared/service/settings.service';
import { dateFormat } from '@shared/utils/dates';
import { localNumber } from '@shared/utils/quran-text';

/**
 * The window that shows what a settings file holds before it is loaded (F47, RT-24): when it was saved, how many notes, marks
 * and the rest it has beside those of this device, and the two ways to load it. Closing it changes nothing.
 */
@Component({
  selector: 'tj-load-file',
  imports: [TranslatePipe, ButtonComponent, SheetComponent],
  template: `
    <tj-sheet [heading]="'settings.loadTitle' | translate" [closeLabel]="'common.close' | translate" (closed)="closed.emit()">
      @if (saved(); as d) {
        <p class="text-sm text-muted">{{ 'settings.loadSaved' | translate: { d: d } }}</p>
      }
      @if (file().counts.length) {
        <table class="mt-3 w-full text-sm">
          <thead>
            <tr class="text-muted">
              <td></td>
              <th scope="col" class="pb-1 text-center font-normal">{{ 'settings.loadInFile' | translate }}</th>
              <th scope="col" class="pb-1 text-center font-normal">{{ 'settings.loadHere' | translate }}</th>
            </tr>
          </thead>
          <tbody>
            @for (c of file().counts; track c.name) {
              <tr class="border-t border-border">
                <th scope="row" class="py-1.5 text-start font-normal">{{ c.name | translate }}</th>
                <td class="text-center">{{ num(c.file) }}</td>
                <td class="text-center">{{ num(c.here) }}</td>
              </tr>
            }
          </tbody>
        </table>
      }
      @if (file().unread; as n) {
        <p class="mt-3 text-sm text-dot">{{ 'settings.loadUnread' | translate: { n: num(n) } }}</p>
      }
      <div class="mt-5">
        <tj-button variant="filled" (pressed)="load('add')">{{ 'settings.loadAdd' | translate }}</tj-button>
        <p class="mt-1 text-sm text-muted">{{ 'settings.loadAddNote' | translate }}</p>
      </div>
      <div class="mt-4">
        <tj-button (pressed)="load('replace')">{{ 'settings.loadReplace' | translate }}</tj-button>
        <p class="mt-1 text-sm text-muted">{{ 'settings.loadReplaceNote' | translate }}</p>
      </div>
      @if (failed()) {
        <p class="mt-4 text-sm text-dot" role="alert">{{ 'settings.loadFailed' | translate }}</p>
      }
    </tj-sheet>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadFileComponent {
  /** The file, already read. */
  readonly file = input.required<OpenedFile>();

  /** Emitted when it is closed without loading. */
  readonly closed = output<void>();

  /** Emitted when the file is loaded, with the language it asks for. */
  readonly loaded = output<string>();

  /** Loads the file. */
  private readonly files = inject(SettingsFileService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** Whether the browser refused it. */
  protected readonly failed = signal(false);

  /** When the file was saved, in the interface language. */
  protected readonly saved = computed(() => {
    const at = this.file().saved;
    return at ? dateFormat(this.settings.preferences().lang, { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(at) : null;
  });

  /**
   * A number in the interface language.
   *
   * @param n the number
   * @returns the number, formatted
   */
  protected num(n: number): string {
    return localNumber(n, this.settings.preferences().lang);
  }

  /**
   * Loads the file.
   *
   * @param mode added to what is here, or in its place
   */
  protected load(mode: LoadMode): void {
    const done = this.files.load(this.file(), mode);
    this.failed.set(!done);
    if (done) {
      this.loaded.emit(this.settings.preferences().lang);
    }
  }
}
