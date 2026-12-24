import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { DirectionCardComponent } from '@shared/component/business/appearance/direction-card';
import { ThemeChipsComponent } from '@shared/component/business/appearance/theme-chips';
import { localNumber } from '@shared/utils/quran-text';
import { SwitchComponent } from '@shared/component/general/switch/switch';
import { DIRECTIONS } from '@shared/constants/directions';
import { LANGUAGES, languageOf } from '@shared/constants/languages';
import { LocalStore } from '@shared/service/local-store';
import { Preferences } from '@shared/service/preferences';
import { SettingsService } from '@shared/service/settings.service';
import { TextDisplayService } from '@shared/service/text-display.service';
import { dayKey, parseSettingsFile, SettingsFile } from '@shared/utils/study';
import { ButtonComponent } from '@shared/component/general/button/button';
import { ChoiceComponent } from '@shared/component/general/choice/choice';
import { FileButtonComponent } from '@shared/component/general/file-button/file-button';

/** The key, inside a settings file, of the language and appearance (kept in a cookie, not in the browser's storage). */
const PREFERENCES_KEY = '_preferences';

/**
 * Settings (design 7): the language, the colour direction with day or night, the tashkeel of every text but the
 * Quran (shown by default; each section's own switch can change it for itself), links to the prayer-time method and the
 * Hijri adjustment, and the settings file (F47) — save everything the device keeps (settings, markers, notes, progress)
 * to a file and load it on another device; there are no accounts. The file never leaves the visitor's hands.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-settings',
  imports: [TranslatePipe, RouterLink, DirectionCardComponent, ThemeChipsComponent, SwitchComponent, ButtonComponent, ChoiceComponent, FileButtonComponent],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsComponent {
  /** The language and appearance. */
  protected readonly settings = inject(SettingsService);

  /** How the visitor reads the texts. */
  protected readonly text = inject(TextDisplayService);

  /** The browser's storage. */
  private readonly store = inject(LocalStore);

  /** Opens another page. */
  private readonly router = inject(Router);

  /** The document, for the download and the reload. */
  private readonly document = inject(DOCUMENT);

  /** The colour directions. */
  protected readonly directions = DIRECTIONS;

  /** Language names use each language's native font and direction. */
  protected readonly languages = LANGUAGES;

  /** What loading a file gave: `loaded`, `bad`, or nothing yet. */
  protected readonly fileResult = signal<'loaded' | 'bad' | null>(null);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Direction count in the same digits as the rest of the web. */
  protected readonly count = computed(() => localNumber(this.directions.length, this.lang()));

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

  /** Saves everything the device keeps to a file the visitor downloads. */
  protected save(): void {
    const file: SettingsFile = {
      app: 'tajweed',
      version: 1,
      saved: new Date().toISOString(),
      data: { ...this.store.readAll(), [PREFERENCES_KEY]: this.settings.preferences() },
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 1)], { type: 'application/json' }));
    const a = this.document.createElement('a');
    a.href = url;
    a.download = `tajweed-settings-${dayKey(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  /**
   * Loads a settings file: replaces what the device keeps, then reloads the page so every screen reads it.
   *
   * @param chosen the file the visitor chose
   */
  protected async load(chosen: File): Promise<void> {
    const text = await chosen.text();
    const file = text ? parseSettingsFile(text) : null;
    if (!file) {
      this.fileResult.set('bad');
      return;
    }
    const { [PREFERENCES_KEY]: prefs, ...data } = file.data as Record<string, unknown>;
    this.store.replaceAll(data);
    const p = prefs as Partial<Preferences> | undefined;
    if (p && typeof p.direction === 'string' && typeof p.night === 'boolean' && DIRECTIONS.some((d) => d.id === p.direction)) {
      this.settings.useAppearance(p.direction, p.night);
      this.settings.save();
    }
    this.fileResult.set('loaded');
    const lang = p && typeof p.lang === 'string' && languageOf(p.lang) ? p.lang : this.lang();
    this.document.location.assign(`/${lang}/settings`);
  }
}
