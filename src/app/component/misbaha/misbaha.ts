import { afterNextRender, ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalStore } from '@shared/service/local-store';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { dayKey } from '@shared/utils/study';
import { ButtonComponent } from '@shared/component/general/button/button';
import { ChoiceComponent } from '@shared/component/general/choice/choice';
import { ToggleGroupComponent, ToggleOption } from '@shared/component/general/toggle-group/toggle-group';

/** The day's total, kept on the device. */
interface DayTotal {
  /** The day, `YYYY-MM-DD` in the visitor's time. */
  readonly day: string;
  /** How many times were counted that day. */
  readonly total: number;
}

/** The counts the visitor can choose: 33, 100, or open (no round). */
const TARGETS = [33, 100, 0] as const;

/**
 * The misbaha (F24, design 3): tap the ring to count, a round of 33 or 100 or an open count, a short vibration at the end
 * of each round, the rounds and the day's total — on the device only. It shows no dhikr words of its own (AGENTS.md
 * §6.10): it links to the adhkar of «حصن المسلم», each with its count and its own counter, and to HadeethEnc's hadiths
 * on dhikr. No reminder.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-misbaha',
  imports: [TranslatePipe, RouterLink, ButtonComponent, ChoiceComponent, ToggleGroupComponent],
  templateUrl: './misbaha.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MisbahaComponent {
  /** The device's storage. */
  private readonly store = inject(LocalStore);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The counts to choose from. */
  protected readonly targets = TARGETS;

  /** The counts as choices: a number in the interface language, or «open». */
  protected readonly targetOptions = computed<ToggleOption[]>(() =>
    this.targets.map((t) => (t ? { value: t, label: this.num(t) } : { value: t, label: '', key: 'misbaha.open' })),
  );

  /** The chosen count (0 = open). */
  protected readonly target = signal<number>(this.store.read('misbahaTarget', 33));

  /** The count in the current round. */
  protected readonly count = signal(0);

  /** The rounds finished. */
  protected readonly rounds = signal(0);

  /** The day's total (read in the browser only). */
  protected readonly today = signal<DayTotal | null>(null);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The ring's progress, 0 to 1 (an open count keeps the ring full). */
  protected readonly progress = computed(() => (this.target() ? this.count() / this.target() : 1));

  /** Reads the day's total once the page is in the browser. */
  constructor() {
    afterNextRender(() => {
      const key = dayKey(new Date());
      const saved = this.store.read<DayTotal | null>('misbahaToday', null);
      this.today.set(saved && saved.day === key ? saved : { day: key, total: 0 });
    });
  }

  /** Counts one; at the end of a round, starts the next and vibrates briefly where the device can. */
  protected tap(): void {
    const next = this.count() + 1;
    const t = this.target();
    if (t && next >= t) {
      this.count.set(0);
      this.rounds.update((r) => r + 1);
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(120);
      }
    } else {
      this.count.set(next);
    }
    const key = dayKey(new Date());
    const current = this.today();
    const day: DayTotal = { day: key, total: (current && current.day === key ? current.total : 0) + 1 };
    this.today.set(day);
    this.store.write('misbahaToday', day);
  }

  /**
   * Chooses the count of a round; the current round starts again.
   *
   * @param t 33, 100, or 0 for open
   */
  protected choose(t: number): void {
    this.target.set(t);
    this.store.write('misbahaTarget', t);
    this.count.set(0);
  }

  /** Starts again from zero (the day's total stays). */
  protected reset(): void {
    this.count.set(0);
    this.rounds.set(0);
  }

  /**
   * A number in the interface language.
   *
   * @param n the number
   * @returns the number, formatted
   */
  protected num(n: number): string {
    return localNumber(n, this.lang());
  }
}
