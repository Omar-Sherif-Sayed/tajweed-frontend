import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { LocalStore } from '@shared/service/local-store';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { DayTotal } from '@shared/utils/kept';
import { dayKey } from '@shared/utils/study';
import { ButtonComponent } from '@shared/component/general/button/button';
import { ChoiceComponent } from '@shared/component/general/choice/choice';
import { ToggleGroupComponent, ToggleOption } from '@shared/component/general/toggle-group/toggle-group';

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

  /** The total of the last day counted, as the device keeps it (read in the browser only). */
  private readonly kept = this.store.list('misbahaToday', null, true);

  /** The day's total. */
  protected readonly today = computed<DayTotal | null>(() => {
    const last = this.kept.value();
    return last?.day === dayKey(new Date()) ? last : null;
  });

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The ring's progress, 0 to 1 (an open count keeps the ring full). */
  protected readonly progress = computed(() => (this.target() ? this.count() / this.target() : 1));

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
    const day = dayKey(new Date());
    this.kept.update((now) => ({ day, total: (now?.day === day ? now.total : 0) + 1 }));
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
