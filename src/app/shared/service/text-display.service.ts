import { computed, inject, Injectable, signal } from '@angular/core';
import { LocalStore } from './local-store';

/** The sections of religious texts (never the Quran itself) that have the text tools. */
export type TextSection = 'adhkar' | 'dictionary' | 'duas' | 'hadith' | 'tafsir' | 'virtues';

/**
 * The sections whose tashkeel can be hidden: only those where every Quran passage is marked, so that it keeps its
 * marks — «حصن المسلم», the duas, the ruqyah and the Names of Allah (their passages come from Tanzil). Not yet the hadith and the tafsirs: checked on 2026-12-09,
 * HadeethEnc and sunnah.com quote ayahs inside a hadith without brackets (e.g. HadeethEnc 3384, sunnah.com's story of
 * al-Khidr), and al-Tabari's tafsir writes ayahs fully vocalised with no mark around them; they keep their tashkeel
 * until the backend marks the Quran in them.
 */
const SWITCHABLE: ReadonlySet<TextSection> = new Set<TextSection>(['adhkar', 'duas', 'virtues']);

/** The smallest and largest text size step. */
const SIZE_MIN = -2;
const SIZE_MAX = 4;

/** How much one step enlarges the text. */
const SIZE_STEP = 0.125;

/**
 * How the visitor reads the texts (the author, 2026-12-09): the tashkeel shown or hidden — one setting for every
 * section, which each section's own switch can change for itself — and the text size. Shown by default; kept on the
 * device only. Hiding the tashkeel is a display layer (`shared/utils/tashkeel.ts`): the stored text never changes and
 * the Quran keeps its marks everywhere.
 */
@Injectable({ providedIn: 'root' })
export class TextDisplayService {
  /** The browser's storage. */
  private readonly store = inject(LocalStore);

  /** Whether the tashkeel is shown, for every section that has no choice of its own. */
  readonly tashkeel = signal(this.store.read<boolean>('text.tashkeel', true));

  /** The choice a section's own switch made, by section. */
  private readonly bySection = signal(this.store.read<Partial<Record<TextSection, boolean>>>('text.tashkeelBySection', {}));

  /** The text size step: 0 is the page's size, each step an eighth more or less. */
  readonly sizeStep = signal(this.store.read<number>('text.size', 0));

  /** The factor the texts are enlarged by. */
  readonly scale = computed(() => 1 + this.sizeStep() * SIZE_STEP);

  /** Whether the text can grow. */
  readonly canGrow = computed(() => this.sizeStep() < SIZE_MAX);

  /** Whether the text can shrink. */
  readonly canShrink = computed(() => this.sizeStep() > SIZE_MIN);

  /**
   * Whether a section's tashkeel can be hidden (`SWITCHABLE`).
   *
   * @param section the section
   * @returns whether it has the switch
   */
  switchable(section: TextSection): boolean {
    return SWITCHABLE.has(section);
  }

  /**
   * Whether a section shows the tashkeel.
   *
   * @param section the section
   * @returns its own choice, or the general setting; always for a section that cannot hide it
   */
  shown(section: TextSection): boolean {
    return !this.switchable(section) || (this.bySection()[section] ?? this.tashkeel());
  }

  /**
   * The general setting (the settings page): applies to every section, so the sections' own choices are cleared.
   *
   * @param shown whether the tashkeel is shown
   */
  setAll(shown: boolean): void {
    this.tashkeel.set(shown);
    this.bySection.set({});
    this.store.write('text.tashkeel', shown);
    this.store.write('text.tashkeelBySection', {});
  }

  /**
   * A section's own switch.
   *
   * @param section the section
   * @param shown whether the tashkeel is shown there
   */
  setSection(section: TextSection, shown: boolean): void {
    this.bySection.set({ ...this.store.read<Partial<Record<TextSection, boolean>>>('text.tashkeelBySection', this.bySection()), [section]: shown });
    this.store.write('text.tashkeelBySection', this.bySection());
  }

  /**
   * Makes the texts larger or smaller by one step, within the limits.
   *
   * @param by +1 to enlarge, -1 to reduce
   */
  resize(by: 1 | -1): void {
    this.sizeStep.update((s) => Math.min(SIZE_MAX, Math.max(SIZE_MIN, s + by)));
    this.store.write('text.size', this.sizeStep());
  }
}
