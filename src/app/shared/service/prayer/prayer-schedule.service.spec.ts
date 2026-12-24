import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MinuteClock } from '@shared/service/minute-clock.service';
import { SettingsService } from '@shared/service/settings.service';
import { Place, prayerTimes } from './prayer-calc';
import { PrayerSchedule } from './prayer-schedule.service';
import { PrayerSettings } from './prayer-settings.service';

describe('PrayerSchedule', () => {
  const location = { lat: 30.04, lng: 31.24 };
  const day = new Date(2026, 11, 24);
  const tomorrow = new Date(2026, 11, 25);
  const today = prayerTimes(location, day, 'Egypt', 'standard');
  const fajr = prayerTimes(location, tomorrow, 'Egypt', 'standard').fajr;
  const now = signal<Date | null>(null);
  const place = signal<Place | null>(null);
  let schedule: PrayerSchedule;

  beforeEach(() => {
    now.set(null);
    place.set(null);
    TestBed.configureTestingModule({ providers: [
      { provide: MinuteClock, useValue: { now } },
      { provide: PrayerSettings, useValue: { place, method: () => 'Egypt', school: () => 'standard' } },
      { provide: SettingsService, useValue: { preferences: () => ({ lang: 'en' }) } },
    ] });
    schedule = TestBed.inject(PrayerSchedule);
  });

  it('gives no example times on the server or before a place is chosen', () => {
    place.set(location);
    expect(schedule.today()).toBeNull();
    place.set(null);
    now.set(day);
    expect(schedule.next()).toBeNull();
    expect(schedule.today()).toBeNull();
  });

  it('skips sunrise and updates the remaining minutes without recalculating the day', () => {
    place.set(location);
    now.set(new Date(today.dhuhr.getTime() - 120_000));
    const first = schedule.today();
    expect(schedule.next()).toMatchObject({ name: 'dhuhr', m: '2' });
    now.set(new Date(today.dhuhr.getTime() - 60_000));
    expect(schedule.next()?.m).toBe('1');
    expect(schedule.today()).toBe(first);
    now.set(today.fajr);
    expect(schedule.next()?.name).toBe('dhuhr');
  });

  it('uses the following Fajr for both the next prayer and last third after Isha', () => {
    place.set(location);
    now.set(today.isha);
    expect(schedule.next()).toMatchObject({ name: 'fajr', time: fajr });
    expect(schedule.lastThird()?.fajr).toEqual(fajr);
    expect(schedule.stops()[0]).toEqual({ name: 'fajr', time: fajr });
    expect(schedule.stops().slice(1).map((stop) => stop.time)).toEqual(Object.values(today).slice(1));
    now.set(tomorrow);
    expect(schedule.today()?.fajr).toEqual(fajr);
  });
});
