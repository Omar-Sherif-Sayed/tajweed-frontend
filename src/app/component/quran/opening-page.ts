import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { mushafNumber } from '@shared/utils/quran-text';

/** One opening leaf. The parent owns the shared illumination and projects its seven live lines. */
@Component({
  selector: 'tj-opening-page',
  standalone: true,
  templateUrl: './opening-page.html',
  styleUrl: './opening-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OpeningPageComponent {
  /** The printed page, including the leaf shown alone on narrow screens. */
  readonly page = input.required<number>();

  /** The written name of the juz above the frame. */
  readonly juz = input.required<string>();

  /** The Arabic surah name, also used while the ligatures load. */
  readonly name = input.required<string>();

  /** The order of the surah on the upper panel. */
  readonly order = input.required<number>();

  /** The surah's full ayah count on the lower panel. */
  readonly count = input.required<number>();

  /** Whether the two name ligatures can replace plain Arabic. */
  readonly namesReady = input.required<boolean>();

  /** Printed Arabic-Indic digits, independent of the interface language. */
  protected readonly digits = mushafNumber;
}
