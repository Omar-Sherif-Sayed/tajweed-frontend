import { inject, Injectable, Signal } from '@angular/core';
import { bothTexts, ByAyah, sameRange, withAyah } from '@shared/utils/kept';
import { dayKey, DayItem, DayRecord, HifzRange, Khatma, REVIEW_AFTER_DAYS } from '@shared/utils/study';
import { LocalStore } from './local-store';

/**
 * The visitor's study tools, kept on the device only (AGENTS.md §2 — no accounts; privacy policy §2): memorised ranges
 * and their reviews (F30), the khatma (F31), notes on ayahs (F32), the prayer and fasting record (F37). No reminder of
 * any kind (the only notification is the adhan).
 *
 * Every change is written onto what the device holds at that moment, which another tab may have changed (`LocalStore.list`).
 */
@Injectable({ providedIn: 'root' })
export class StudyService {
  /** The browser's storage. */
  private readonly store = inject(LocalStore);

  /** The memorised ranges, as the device keeps them. */
  private readonly keptHifz = this.store.list('hifz', []);

  /** The khatma, as the device keeps it. */
  private readonly keptKhatma = this.store.list('khatma', null);

  /** The notes, as the device keeps them. */
  private readonly keptNotes = this.store.list('notes', {});

  /** The prayer and fasting record, as the device keeps it. */
  private readonly keptTracker = this.store.list('tracker', {});

  /** The memorised ranges. */
  readonly hifz: Signal<readonly HifzRange[]> = this.keptHifz.value;

  /** The khatma, or `null`. */
  readonly khatma: Signal<Khatma | null> = this.keptKhatma.value;

  /** The notes: `surah:ayah` → text. */
  readonly notes: Signal<ByAyah> = this.keptNotes.value;

  /** The prayer and fasting record: day key → record. */
  readonly tracker: Signal<Readonly<Record<string, DayRecord>>> = this.keptTracker.value;

  /**
   * Adds a memorised range; its reviews start today.
   *
   * @param surah the surah
   * @param from the first ayah
   * @param to the last ayah
   */
  addRange(surah: number, from: number, to: number): void {
    const range: HifzRange = { surah, from: Math.min(from, to), to: Math.max(from, to), learned: dayKey(new Date()), reviews: 0 };
    this.keptHifz.update((now) => [...now, range]);
  }

  /**
   * Records a review of a range.
   *
   * @param range the range, as it is shown
   */
  reviewed(range: HifzRange): void {
    this.keptHifz.update((now) => {
      const at = placeOf(now, range);
      return now.map((r, i) => (i === at ? { ...r, reviews: Math.min(REVIEW_AFTER_DAYS.length, r.reviews + 1) } : r));
    });
  }

  /**
   * Removes a range.
   *
   * @param range the range, as it is shown
   */
  removeRange(range: HifzRange): void {
    this.keptHifz.update((now) => {
      const at = placeOf(now, range);
      return now.filter((_, i) => i !== at);
    });
  }

  /**
   * Starts a khatma.
   *
   * @param days in how many days
   */
  startKhatma(days: number): void {
    this.keptKhatma.update(() => ({ days, started: dayKey(new Date()), readThrough: 0 }));
  }

  /**
   * Records that the pages up to `page` are read.
   *
   * @param page the last page read
   */
  readKhatmaThrough(page: number): void {
    this.keptKhatma.update((k) => k && { ...k, readThrough: Math.max(k.readThrough, page) });
  }

  /** Ends the khatma. */
  endKhatma(): void {
    this.keptKhatma.update(() => null);
  }

  /**
   * Saves a note on an ayah, or removes it when the text is empty. When another tab has changed the same note since the
   * visitor began to write, both texts stay.
   *
   * @param surah the surah
   * @param ayah the ayah
   * @param text the note
   * @param seen the note as it was when the visitor began; without it, as it is shown now
   */
  saveNote(surah: number, ayah: number, text: string, seen?: string): void {
    const key = `${surah}:${ayah}`;
    const began = seen ?? this.notes()[key] ?? '';
    const written = text.trim();
    this.keptNotes.update((now) => {
      const kept = now[key] ?? '';
      const next = written === began ? kept : kept === began || !kept ? written : written ? bothTexts(kept, written) : kept;
      return withAyah(now, key, next);
    });
  }

  /**
   * Ticks or unticks an item of a day: the opposite of what is shown.
   *
   * @param day the day key
   * @param item the prayer or the fast
   */
  toggle(day: string, item: DayItem): void {
    const done = !this.tracker()[day]?.[item];
    this.keptTracker.update((now) => ({ ...now, [day]: { ...now[day], [item]: done } }));
  }
}

/**
 * Where a shown range stands in the list the device holds now.
 *
 * @param now the list
 * @param range the range, as it is shown
 * @returns its place, or −1 when another tab has removed it
 */
function placeOf(now: readonly HifzRange[], range: HifzRange): number {
  const exact = now.findIndex((r) => sameRange(r, range) && r.reviews === range.reviews);
  return exact >= 0 ? exact : now.findIndex((r) => sameRange(r, range));
}
