import { computed, inject, Injectable } from '@angular/core';
import { addDays } from '@shared/service/hijri.service';
import { MinuteClock } from '@shared/service/minute-clock.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { lastThirdOfNight, nextPrayer, prayerTimes, TIME_NAMES } from './prayer-calc';
import { PrayerSettings } from './prayer-settings.service';
import { intlLocale } from '@shared/utils/digits';

/** The local timetable shared by the home and prayer page. No location or time is ever requested by the server. */
@Injectable({ providedIn: 'root' })
export class PrayerSchedule {
  /** The settings saved on this device. */
  private readonly prayer = inject(PrayerSettings);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** Time in the browser only. */
  readonly now = inject(MinuteClock).now;

  /** Recalculate the two timetables at local midnight or when settings change, not on every tick. */
  private readonly day = computed(() => {
    const now = this.now();
    return now ? new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() : null;
  });

  /** Local calendar days may differ from 24 hours at a change of daylight saving time. */
  private readonly schedule = computed(() => {
    const day = this.day();
    const place = this.prayer.place();
    if (day === null || !place) return null;
    const date = new Date(day);
    const method = this.prayer.method();
    const school = this.prayer.school();
    const today = prayerTimes(place, date, method, school);
    const fajr = prayerTimes(place, addDays(date, 1), method, school).fajr;
    if (![...Object.values(today), fajr].every((time) => Number.isFinite(time.getTime()))) return null;
    return { today, fajr, place, date, method, school };
  });

  /** The day's six stops, including sunrise. */
  readonly today = computed(() => this.schedule()?.today ?? null);

  /** The next prayer and remaining whole minutes. After Isha the time is tomorrow's Fajr. */
  readonly next = computed(() => {
    const now = this.now();
    const schedule = this.schedule();
    if (!now || !schedule) return null;
    const next = nextPrayer(schedule.today, schedule.fajr, now);
    const minutes = Math.max(0, Math.round((next.time.getTime() - now.getTime()) / 60_000));
    return { ...next, h: this.num(Math.floor(minutes / 60)), m: this.num(minutes % 60) };
  });

  /**
   * The six times to list. The next prayer carries its own moment, so after Isha Fajr shows tomorrow's time, the same as
   * in the panel above the list.
   */
  readonly stops = computed(() => {
    const today = this.today();
    const next = this.next();
    return today ? TIME_NAMES.map((name) => ({ name, time: name === next?.name ? next.time : today[name] })) : [];
  });

  /** Only the prayer page asks for the final third of tonight. */
  readonly lastThird = computed(() => {
    const schedule = this.schedule();
    if (!schedule) return null;
    const { place, date, method, school, today, fajr } = schedule;
    return { starts: lastThirdOfNight(place, date, method, school), maghrib: today.maghrib, fajr };
  });

  /** One formatter per language for all six times. */
  readonly formatter = computed(() =>
    new Intl.DateTimeFormat(intlLocale(this.settings.preferences().lang), { hour: 'numeric', minute: '2-digit' }),
  );

  /**
   * A number in the interface language.
   *
   * @param n the number
   * @returns the number, formatted
   */
  private num(n: number): string {
    return localNumber(n, this.settings.preferences().lang);
  }
}
