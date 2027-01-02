import { DOCUMENT } from '@angular/common';
import { afterNextRender, ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { DirectionCardComponent } from '@shared/component/business/appearance/direction-card';
import { ThemeChipsComponent } from '@shared/component/business/appearance/theme-chips';
import { localNumber } from '@shared/utils/quran-text';
import { SwitchComponent } from '@shared/component/general/switch/switch';
import { DIRECTIONS } from '@shared/constants/directions';
import { LANGUAGES } from '@shared/constants/languages';
import { OpenedFile, SettingsFileService } from '@shared/service/settings-file.service';
import { SettingsService } from '@shared/service/settings.service';
import { TextDisplayService } from '@shared/service/text-display.service';
import { dayKey } from '@shared/utils/study';
import { ButtonComponent } from '@shared/component/general/button/button';
import { ChoiceComponent } from '@shared/component/general/choice/choice';
import { FileButtonComponent } from '@shared/component/general/file-button/file-button';
import { LoadFileComponent } from './load-file';

/**
 * Settings (design 7): the language, the colour direction with day or night, the tashkeel of every text but the
 * Quran (shown by default; each section's own switch can change it for itself), links to the prayer-time method and the
 * Hijri adjustment, and the settings file (F47) — save everything the device keeps (settings, markers, notes, progress)
 * to a file and load it on another device; there are no accounts. The file never leaves the visitor's hands, and nothing here
 * is taken away by a file before the visitor has seen what it holds (`load-file.ts`).
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-settings',
  imports: [TranslatePipe, RouterLink, DirectionCardComponent, ThemeChipsComponent, SwitchComponent, ButtonComponent, ChoiceComponent, FileButtonComponent, LoadFileComponent],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsComponent {
  /** The language and appearance. */
  protected readonly settings = inject(SettingsService);

  /** How the visitor reads the texts. */
  protected readonly text = inject(TextDisplayService);

  /** The settings file. */
  private readonly files = inject(SettingsFileService);

  /** Opens another page. */
  private readonly router = inject(Router);

  /** The document, for the download and the reload. */
  private readonly document = inject(DOCUMENT);

  /** The colour directions. */
  protected readonly directions = DIRECTIONS;

  /** Language names use each language's native font and direction. */
  protected readonly languages = LANGUAGES;

  /** What is said of a file: it is not ours, the one saved is not whole, or an undo the browser refused. */
  protected readonly fileProblem = signal<'settings.badFile' | 'settings.saveUnread' | 'settings.loadFailed' | null>(null);

  /** The file the visitor chose, while the window asks how to load it. */
  protected readonly opened = signal<OpenedFile | null>(null);

  /** Whether the last file loaded in this tab can be undone. */
  protected readonly canUndo = signal(false);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Direction count in the same digits as the rest of the web. */
  protected readonly count = computed(() => localNumber(this.directions.length, this.lang()));

  /** Offers the undo of a load, once the page is in the browser. */
  constructor() {
    afterNextRender(() => this.canUndo.set(this.files.canUndo()));
  }

  /**
   * Apply and save an appearance immediately on this screen.
   *
   * @param direction the selected palette
   * @param night true for the night painting
   */
  protected apply(direction: string, night: boolean): void {
    this.settings.useAppearance(direction, night);
    this.settings.save();
  }

  /**
   * Switches the language: the same page under the new language.
   *
   * @param code the language's code
   */
  protected async chooseLanguage(code: string): Promise<void> {
    if (await this.router.navigateByUrl(`/${code}/settings`)) this.settings.save();
  }

  /** Saves everything the device keeps to a file the visitor downloads; says so when something could not be read. */
  protected save(): void {
    const { text, whole } = this.files.write();
    const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    const a = this.document.createElement('a');
    a.href = url;
    a.download = `tajweed-settings-${dayKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.fileProblem.set(whole ? null : 'settings.saveUnread');
  }

  /**
   * Reads the file the visitor chose and shows what it holds; nothing is loaded yet.
   *
   * @param chosen the file
   */
  protected async open(chosen: File): Promise<void> {
    const text = await chosen.text().catch(() => '');
    const file = this.files.read(text);
    this.opened.set(file);
    this.fileProblem.set(file ? null : 'settings.badFile');
  }

  /**
   * Draws the page again, so that every screen reads what was loaded.
   *
   * @param lang the language to draw it in
   */
  protected drawAgain(lang: string): void {
    this.document.location.assign(`/${lang}/settings`);
  }

  /** Brings back what was there before the last file was loaded. */
  protected undo(): void {
    if (this.files.undo()) {
      this.drawAgain(this.lang());
    } else {
      this.fileProblem.set('settings.loadFailed');
    }
  }
}
