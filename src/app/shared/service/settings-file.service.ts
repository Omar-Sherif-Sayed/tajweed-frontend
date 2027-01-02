import { inject, Injectable } from '@angular/core';
import { DIRECTIONS } from '@shared/constants/directions';
import { languageOf } from '@shared/constants/languages';
import { isKeptKey, KEPT, KEPT_KEYS, KeptKey, ListKey } from '@shared/utils/kept';
import { parseSettingsFile, SettingsFile } from '@shared/utils/study';
import { LocalStore, RawValues } from './local-store';
import { Preferences } from './preferences';
import { SettingsService } from './settings.service';

/** The key, inside a settings file, of the language and appearance (kept in a cookie, not in the browser's storage). */
const PREFERENCES_KEY = '_preferences';

/** Where the copy made before a load waits: this tab's own storage, which has its own room and ends with the tab. */
const BEFORE_KEY = 'tajweed.before-load';

/** What the visitor made, in the order the window shows it, each with the text key of its name. */
const COUNTED: readonly (readonly [ListKey, string])[] = [
  ['notes', 'feature.f32'],
  ['markers', 'feature.f25'],
  ['hifz', 'feature.f30'],
  ['khatma', 'feature.f31'],
  ['tracker', 'feature.f37'],
  ['books', 'feature.f14'],
  ['topics', 'feature.f54'],
  ['seerah', 'feature.f55'],
];

/** How much of one thing the file and the device hold. */
export interface FileCount {
  /** The text key of its name. */
  readonly name: string;
  /** How many the file holds. */
  readonly file: number;
  /** How many the device holds. */
  readonly here: number;
}

/** A settings file that was read, before anything of it is loaded. */
export interface OpenedFile {
  /** When it was saved, or `null` when it does not say. */
  readonly saved: Date | null;
  /** What it holds beside what the device holds. */
  readonly counts: readonly FileCount[];
  /** How many of its values cannot be read, and are left out. */
  readonly unread: number;
  /** Its good values, by key. */
  readonly values: ReadonlyMap<KeptKey, unknown>;
  /** Its language and appearance, when they are good. */
  readonly preferences: Preferences | null;
}

/** How a file is loaded: added to what is here, or put in its place. */
export type LoadMode = 'add' | 'replace';

/** The language and appearance around a load. */
interface ChangedLook {
  /** Those before it. */
  readonly was: Preferences;
  /** Those of the file. */
  readonly given: Preferences;
}

/** A file ready to be saved. */
export interface WrittenFile {
  /** Its text. */
  readonly text: string;
  /** Whether it holds everything: a value that could not be read is not in it. */
  readonly whole: boolean;
}

/** The copy made before a load. */
interface BeforeLoad {
  /** The texts of every value, as they were. */
  readonly raw: RawValues;
  /** The print of each text the load wrote, to know what was changed since. */
  readonly after: Readonly<Partial<Record<KeptKey, string>>>;
  /** The language and appearance as they were, and those of the file, when the load changed them. */
  readonly look: ChangedLook | null;
}

/**
 * The settings file (F47): everything the device keeps, saved to a file of the visitor's and loaded on another device —
 * there are no accounts, and the file never leaves their hands. Loading takes nothing away unasked (RT-24): the file is
 * {@link read} and shown first, what the device holds is copied aside, all of the file is written or none of it, and
 * {@link undo} brings back what was there.
 */
@Injectable({ providedIn: 'root' })
export class SettingsFileService {
  /** The browser's storage. */
  private readonly store = inject(LocalStore);

  /** The language and appearance. */
  private readonly settings = inject(SettingsService);

  /**
   * The text of a file with everything the device keeps.
   *
   * @returns the text, and whether some value could not be read and is not in it
   */
  write(): WrittenFile {
    const { good, broken } = this.store.values();
    const file: SettingsFile = {
      app: 'tajweed',
      version: 1,
      saved: new Date().toISOString(),
      data: { ...Object.fromEntries(good), [PREFERENCES_KEY]: this.settings.preferences() },
    };
    return { text: JSON.stringify(file, null, 1), whole: broken.length === 0 };
  }

  /**
   * Reads a file, and changes nothing.
   *
   * @param text the file's text
   * @returns what it holds, or `null` when it is not a settings file or nothing in it can be used
   */
  read(text: string): OpenedFile | null {
    const file = parseSettingsFile(text);
    if (!file) {
      return null;
    }
    const { [PREFERENCES_KEY]: look, ...data } = file.data as Record<string, unknown>;
    const values = new Map<KeptKey, unknown>();
    for (const [key, value] of Object.entries(data)) {
      const good = isKeptKey(key) ? KEPT[key].clean(value) : undefined;
      if (good !== undefined) {
        values.set(key as KeptKey, good);
      }
    }
    const preferences = goodPreferences(look);
    if (!values.size && !preferences) {
      return null;
    }
    const here = this.store.values().good;
    const count = (key: ListKey, held: ReadonlyMap<KeptKey, unknown>): number => (held.has(key) ? (KEPT[key].count?.(held.get(key)) ?? 0) : 0);
    const saved = new Date(file.saved);
    return {
      saved: Number.isNaN(saved.getTime()) ? null : saved,
      counts: COUNTED.map(([key, name]) => ({ name, file: count(key, values), here: count(key, here) })).filter((c) => c.file || c.here),
      unread: Object.keys(data).length - values.size + (look !== undefined && !preferences ? 1 : 0),
      values,
      preferences,
    };
  }

  /**
   * Loads a file that was read.
   *
   * @param file the file
   * @param mode how
   * @returns whether it is loaded; when not, everything is as it was
   */
  load(file: OpenedFile, mode: LoadMode): boolean {
    const here = this.store.values().good;
    const next: Partial<Record<KeptKey, string | null>> = {};
    for (const key of KEPT_KEYS) {
      if (mode === 'add' && file.values.has(key)) {
        next[key] = JSON.stringify(here.has(key) ? KEPT[key].merge(here.get(key), file.values.get(key)) : file.values.get(key));
      } else if (mode === 'add' && here.has(key)) {
        next[key] = JSON.stringify(here.get(key));
      } else if (mode === 'replace') {
        next[key] = file.values.has(key) ? JSON.stringify(file.values.get(key)) : null;
      }
    }
    const given = mode === 'replace' ? file.preferences : null;
    const before: BeforeLoad = {
      // What the browser refused to keep during this visit is copied too.
      raw: { ...this.store.rawValues(), ...Object.fromEntries([...here].map(([key, value]) => [key, JSON.stringify(value)])) },
      after: Object.fromEntries(Object.entries(next).flatMap(([key, text]) => (text === null ? [] : [[key, print(text)]]))),
      look: given && { was: this.settings.preferences(), given },
    };
    const earlier = this.aside();
    try {
      sessionStorage.setItem(BEFORE_KEY, JSON.stringify(before));
    } catch {
      return false;
    }
    if (!this.store.replace(next)) {
      this.putAside(earlier);
      return false;
    }
    if (given) {
      this.look(given);
    }
    return true;
  }

  /**
   * Whether the last load of this tab can be undone.
   *
   * @returns whether it can
   */
  canUndo(): boolean {
    return this.aside() !== null;
  }

  /**
   * Brings back what was there before the last load. What was written since stays: a value changed after the load is joined
   * with the one before it.
   *
   * @returns whether it is done; when not, everything is as it was
   */
  undo(): boolean {
    const text = this.aside();
    if (text === null) {
      return false;
    }
    const before = JSON.parse(text) as BeforeLoad;
    const now = this.store.rawValues();
    const next: Partial<Record<KeptKey, string | null>> = {};
    for (const key of KEPT_KEYS) {
      const was = before.raw[key] ?? null;
      const is = now[key] ?? null;
      const untouched = (is === null ? undefined : print(is)) === before.after[key];
      next[key] = untouched ? was : was === null || is === null ? (is ?? was) : joined(key, is, was);
    }
    if (!this.store.replace(next)) {
      return false;
    }
    this.putAside(null);
    if (before.look && JSON.stringify(before.look.given) === JSON.stringify(this.settings.preferences())) {
      this.look(before.look.was);
    }
    return true;
  }

  /**
   * Uses a language and appearance and remembers them. The page is opened again in that language by who asked for it.
   *
   * @param preferences the language and appearance
   */
  private look(preferences: Preferences): void {
    this.settings.preferences.set(preferences);
    this.settings.useAppearance(preferences.direction, preferences.night);
    this.settings.save();
  }

  /**
   * The copy made before the last load.
   *
   * @returns its text, or `null`
   */
  private aside(): string | null {
    try {
      return sessionStorage.getItem(BEFORE_KEY);
    } catch {
      return null;
    }
  }

  /**
   * Puts the copy back as it was, or takes it away.
   *
   * @param text its text, or `null`
   */
  private putAside(text: string | null): void {
    try {
      if (text === null) {
        sessionStorage.removeItem(BEFORE_KEY);
      } else {
        sessionStorage.setItem(BEFORE_KEY, text);
      }
    } catch {
      // Without this storage there was no copy.
    }
  }
}

/**
 * The language and appearance of a file.
 *
 * @param value what the file holds for them
 * @returns them, or `null` when they are not good
 */
function goodPreferences(value: unknown): Preferences | null {
  const p = value as Partial<Preferences> | null | undefined;
  const lang = typeof p?.lang === 'string' ? languageOf(p.lang) : undefined;
  return lang && typeof p?.night === 'boolean' && typeof p.direction === 'string' && DIRECTIONS.some((d) => d.id === p.direction)
    ? { lang: lang.code, direction: p.direction, night: p.night }
    : null;
}

/**
 * Two texts of one value, joined.
 *
 * @param key the value's key
 * @param is its text now
 * @param was its text before
 * @returns the text of both together, or the one that can be read
 */
function joined(key: KeptKey, is: string, was: string): string {
  const read = (text: string): unknown => {
    try {
      return KEPT[key].clean(JSON.parse(text));
    } catch {
      return undefined;
    }
  };
  const [now, before] = [read(is), read(was)];
  return now === undefined ? was : before === undefined ? is : JSON.stringify(KEPT[key].merge(now, before));
}

/**
 * A short print of a text, to see later whether it is still the same (two 32-bit FNV-1a runs; nothing secret).
 *
 * @param text the text
 * @returns the print
 */
function print(text: string): string {
  let a = 0x811c9dc5;
  let b = 0x1000193;
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 0x1000193);
    b = Math.imul(b ^ text.charCodeAt(i), 0x85ebca6b);
  }
  return `${text.length}.${(a >>> 0).toString(36)}.${(b >>> 0).toString(36)}`;
}
