import { Injectable, signal } from '@angular/core';

/** How long the router may still put a page just opened at its top, in milliseconds. */
const SETTLE = 60;

/** An ayah to be brought in sight. */
export interface AyahFocus {
  /** Its surah. */
  readonly surah: number;
  /** Its number in the surah. */
  readonly ayah: number;
  /** Whether it is also tinted — an ayah found by searching; the recited ayah has its own tint. */
  readonly mark?: boolean;
}

/**
 * The ayah a visitor asked to be taken to — the one being recited (the player bar), or one found in the index (the
 * author, 2026-12-25). The page that shows the Quran brings it in sight once its words are drawn, also when that page is
 * the one already open.
 */
@Injectable({ providedIn: 'root' })
export class AyahFocusService {
  /** The ayah asked for, until it is shown. */
  private readonly asked = signal<AyahFocus | null>(null);

  /** The ayah to be shown, or `null`. */
  readonly wanted = this.asked.asReadonly();

  /**
   * Asks for an ayah to be brought in sight.
   *
   * @param ayah the ayah
   */
  show(ayah: AyahFocus): void {
    this.asked.set({ ...ayah });
  }

  /**
   * Brings the ayah asked for in sight, once the router has done its own scrolling, and forgets it.
   *
   * @param element finds the ayah's first words on the page
   */
  bring(element: () => HTMLElement | null | undefined): void {
    this.asked.set(null);
    setTimeout(() => element()?.scrollIntoView({ block: 'center' }), SETTLE);
  }
}
