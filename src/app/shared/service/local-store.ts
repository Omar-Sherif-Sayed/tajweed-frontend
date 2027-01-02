import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { afterNextRender, inject, Injectable, Injector, PLATFORM_ID, Signal, signal, WritableSignal } from '@angular/core';
import { KEPT, KEPT_KEYS, KeptKey, KeptLists, ListKey, SettingKey } from '@shared/utils/kept';

/** The prefix of every key this application writes, so its entries are easy to tell apart. */
const PREFIX = 'tajweed.';

/** A list or record of the visitor's, shown as the device holds it. */
export interface KeptList<T> {
  /** The value, followed when another tab changes it. */
  readonly value: Signal<T>;
  /**
   * Changes it: the change is made to what the device holds at that moment, never to an older copy.
   *
   * @param change gives the next value from the one held now
   */
  readonly update: (change: (now: T) => T) => void;
}

/** What the device holds, each value read alone. */
export interface HeldValues {
  /** The good values, by key. */
  readonly good: ReadonlyMap<KeptKey, unknown>;
  /** The keys whose value cannot be read. */
  readonly broken: readonly KeptKey[];
}

/** The raw texts of some values: key → its text, or `null` where there is none. */
export type RawValues = Readonly<Partial<Record<KeptKey, string | null>>>;

/**
 * The browser's storage for what the visitor keeps on the device (AGENTS.md §2: no accounts — the reading position,
 * markers, reader and prayer settings). Never sent anywhere. On the server, and when the browser refuses storage (a
 * private window, blocked site data), reads give the fallback: every screen works without it, and {@link refused} tells
 * the visitor that what they do now is not kept.
 *
 * Each value is read and written alone: a broken one takes nothing with it. What the visitor makes (notes, marks, a record)
 * goes through {@link list}, so that two tabs of the site do not erase each other (RT-24). The rules of each value are in
 * `shared/utils/kept.ts`.
 */
@Injectable({ providedIn: 'root' })
export class LocalStore {
  /** Whether this runs in the browser. */
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** The window, for the word of another tab. */
  private readonly window = inject(DOCUMENT).defaultView;

  /** For what waits for the first drawing. */
  private readonly injector = inject(Injector);

  /** The lists in use, by key. */
  private readonly lists = new Map<ListKey, WritableSignal<unknown>>();

  /** What a list is when the device holds none. */
  private readonly empty = new Map<ListKey, unknown>();

  /** The lists whose last change the browser refused: they live in this page only. */
  private readonly unkept = new Set<ListKey>();

  /** Whether the browser refused to keep something during this visit. */
  readonly refused = signal(false);

  /** Listens to the other tabs of the site. */
  constructor() {
    if (!this.browser) {
      return;
    }
    this.window?.addEventListener('storage', (e) => {
      const key = e.key?.slice(PREFIX.length);
      this.follow(e.key === null ? undefined : (key as ListKey), e.key === null || e.key.startsWith(PREFIX));
    });
    // A page that comes back from the browser's memory has not heard what the others wrote meanwhile.
    this.window?.addEventListener('pageshow', (e) => this.follow(undefined, e.persisted));
  }

  /**
   * Reads a value.
   *
   * @param key the key, without the prefix
   * @param fallback what to return when there is nothing, when it cannot be read, or when storage is unavailable
   * @typeParam T the value's type
   * @returns the value
   */
  read<T>(key: KeptKey, fallback: T): T {
    const raw = this.raw(key);
    const value = raw === null ? undefined : parsed(key, raw);
    return value === undefined ? fallback : (value as T);
  }

  /**
   * Writes a setting.
   *
   * @param key the key, without the prefix
   * @param value the value (JSON)
   */
  write(key: SettingKey, value: unknown): void {
    this.put(key, value);
  }

  /**
   * A list or record of the visitor's.
   *
   * @param key its key, without the prefix
   * @param empty what it is when the device holds none
   * @param late whether it is read after the first drawing, so that the server's page and the browser's first one are the same
   * @returns the list
   */
  list<K extends ListKey>(key: K, empty: KeptLists[K], late = false): KeptList<KeptLists[K]> {
    let held = this.lists.get(key) as WritableSignal<KeptLists[K]> | undefined;
    if (!held) {
      held = signal(late ? empty : this.read(key, empty));
      this.lists.set(key, held as WritableSignal<unknown>);
      this.empty.set(key, empty);
      if (late) {
        afterNextRender(() => this.follow(key), { injector: this.injector });
      }
    }
    const value = held;
    return {
      value: value.asReadonly(),
      update: (change) => {
        const next = change(this.unkept.has(key) ? value() : this.read(key, empty));
        value.set(next);
        if (this.put(key, next)) {
          this.unkept.delete(key);
        } else {
          this.unkept.add(key);
        }
      },
    };
  }

  /**
   * What the visitor has now: what the device holds, and what it refused to hold during this visit.
   *
   * @returns the good values, by key, and the keys whose value cannot be read
   */
  values(): HeldValues {
    const good = new Map<KeptKey, unknown>();
    const broken: KeptKey[] = [];
    for (const key of KEPT_KEYS) {
      const raw = this.raw(key);
      const value = this.unkept.has(key as ListKey) ? this.lists.get(key as ListKey)!() : raw === null ? undefined : parsed(key, raw);
      if (value !== undefined) {
        good.set(key, value);
      } else if (raw !== null) {
        broken.push(key);
      }
    }
    return { good, broken };
  }

  /**
   * The texts of every value, as they stand in the browser's storage.
   *
   * @returns key → text, of the values that are there
   */
  rawValues(): Partial<Record<KeptKey, string>> {
    return Object.fromEntries(KEPT_KEYS.flatMap((key) => {
      const raw = this.raw(key);
      return raw === null ? [] : [[key, raw]];
    }));
  }

  /**
   * Writes many values, all or none: when the browser refuses one, the others are put back as they were.
   *
   * @param next key → its new text, or `null` to remove it
   * @returns whether they are all kept now
   */
  replace(next: RawValues): boolean {
    const keys = Object.keys(next) as KeptKey[];
    const before = new Map(keys.map((key) => [key, this.raw(key)]));
    // What becomes shorter goes first: it makes the room that the longer ones need.
    const growth = (key: KeptKey): number => (next[key]?.length ?? 0) - (before.get(key)?.length ?? 0);
    const set = (key: KeptKey, text: string | null): void => (text === null ? localStorage.removeItem(PREFIX + key) : localStorage.setItem(PREFIX + key, text));
    try {
      for (const key of [...keys].sort((a, b) => growth(a) - growth(b))) {
        set(key, next[key] ?? null);
      }
      this.unkept.clear();
      this.follow();
      return true;
    } catch {
      for (const key of [...keys].sort((a, b) => growth(b) - growth(a))) {
        try {
          set(key, before.get(key) ?? null);
        } catch {
          // The browser refuses everything: nothing was changed either.
        }
      }
      return false;
    }
  }

  /**
   * Shows what the device holds now.
   *
   * @param key one list, or none for all of them
   * @param changed whether something may have changed
   */
  private follow(key?: ListKey, changed = true): void {
    if (!changed) {
      return;
    }
    for (const [name, held] of this.lists) {
      if (key !== undefined && name !== key) {
        continue;
      }
      const now = this.read(name, this.empty.get(name));
      held.set(this.unkept.has(name) ? KEPT[name].merge(now, held()) : now);
    }
  }

  /**
   * The text of a value in the browser's storage.
   *
   * @param key the key
   * @returns the text, or `null` when there is none or the storage is unavailable
   */
  private raw(key: KeptKey): string | null {
    try {
      return this.browser ? localStorage.getItem(PREFIX + key) : null;
    } catch {
      return null;
    }
  }

  /**
   * Writes a value, and remembers when the browser refuses it.
   *
   * @param key the key
   * @param value the value
   * @returns whether it is kept
   */
  private put(key: KeptKey, value: unknown): boolean {
    if (!this.browser) {
      return false;
    }
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
      return true;
    } catch {
      this.refused.set(true);
      return false;
    }
  }
}

/**
 * Reads a value's text.
 *
 * @param key its key
 * @param raw the text
 * @returns the value, or `undefined` when nothing of it can be used
 */
function parsed(key: KeptKey, raw: string): unknown {
  try {
    return KEPT[key].clean(JSON.parse(raw));
  } catch {
    return undefined;
  }
}
