import { FALLBACK_METHOD, methodForTimeZone, nextPrayer, parametersFor, prayerTimes, qiblaBearing } from './prayer-calc';

/** The prayer-time rules (F8, F10, `P2-D1`). */
describe('prayer calculation', () => {
  it('takes the method of the country of the time zone, or the fallback — and says which', () => {
    expect(methodForTimeZone('Africa/Cairo')).toEqual({ id: 'Egypt', fallback: false });
    expect(methodForTimeZone('Asia/Riyadh')).toEqual({ id: 'UmmAlQura', fallback: false });
    expect(methodForTimeZone('Asia/Kuala_Lumpur')).toEqual({ id: 'Malaysia', fallback: false });
    expect(methodForTimeZone('Asia/Tokyo')).toEqual({ id: FALLBACK_METHOD, fallback: true });
    expect(methodForTimeZone(undefined).fallback).toBe(true);
  });

  it('builds a method from the data file, not from the library presets', () => {
    const malaysia = parametersFor('Malaysia', 'standard', { lat: 3.14, lng: 101.69 });
    expect(malaysia.fajrAngle).toBe(18);
    expect(malaysia.ishaAngle).toBe(18);
    expect(malaysia.methodAdjustments.dhuhr).toBe(3);
    const egypt = parametersFor('Egypt', 'standard', { lat: 30.04, lng: 31.24 });
    expect(egypt.methodAdjustments.dhuhr).toBe(0);
    const ummAlQura = parametersFor('UmmAlQura', 'hanafi', { lat: 21.42, lng: 39.83 });
    expect(ummAlQura.ishaInterval).toBe(90);
  });

  it('gives the times of a day in order, Isha 90 minutes after Maghrib in Umm al-Qura', () => {
    const t = prayerTimes({ lat: 21.4225, lng: 39.8262 }, new Date(2026, 10, 26), 'UmmAlQura', 'standard');
    const order = [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha].map((d) => d.getTime());
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect((t.isha.getTime() - t.maghrib.getTime()) / 60_000).toBe(90);
  });

  it('gives the times of the official timetables within a minute', () => {
    // A few published days of each country read on 2026-12-26 (tajweed-docs, prayer-methods.md): Tunisia publishes no sunrise.
    const published: [string, number, number, number, Record<string, string>][] = [
      ['Asia/Dubai', 24.4539, 54.3773, 4, { '2024-07-07': '04:11 05:36 12:30 15:49 19:18 20:43', '2025-01-18': '05:47 07:04 12:35 15:38 18:01 19:18' }],
      ['Asia/Qatar', 25.2867, 51.5333, 3, { '2026-02-18': '04:49 06:07 11:49 15:05 17:32 19:02', '2026-12-09': '04:45 06:08 11:27 14:26 16:46 18:16' }],
      ['Asia/Muscat', 23.588, 58.3829, 4, { '2026-01-01': '05:29 06:49 12:15 15:16 17:36 18:52', '2026-07-02': '03:57 05:24 12:16 15:34 19:03 20:25' }],
      ['Africa/Tunis', 37.276, 9.873, 1, { '2026-01-01': '06:00 - 12:31 14:55 17:17 18:48', '2026-07-01': '03:10 - 12:31 16:17 19:48 21:39' }],
      ['Asia/Jakarta', -6.17291, 106.8187, 7, { '2026-01-01': '04:19 05:39 12:00 15:26 18:14 19:29', '2026-07-02': '04:43 06:00 12:00 15:21 17:53 19:07' }],
    ];
    for (const [zone, lat, lng, offset, days] of published) {
      const method = methodForTimeZone(zone);
      expect(method.fallback).toBe(false);
      for (const [day, times] of Object.entries(days)) {
        const [y, m, d] = day.split('-').map(Number);
        const t = prayerTimes({ lat, lng }, new Date(y, m - 1, d), method.id, 'standard');
        const ours = [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha].map((x) => (x.getTime() - Date.UTC(y, m - 1, d)) / 60_000 + offset * 60);
        times.split(' ').forEach((text, i) => {
          if (text !== '-') {
            const [h, min] = text.split(':').map(Number);
            expect(Math.abs(ours[i] - (h * 60 + min)), `${zone} ${day} ${i}`).toBeLessThanOrEqual(1);
          }
        });
      }
    }
  });

  it('finds the next prayer, skipping sunrise, and tomorrow’s Fajr after Isha', () => {
    const t = prayerTimes({ lat: 30.0444, lng: 31.2357 }, new Date(2026, 10, 26), 'Egypt', 'standard');
    const tomorrow = new Date(t.fajr.getTime() + 24 * 3600_000);
    expect(nextPrayer(t, tomorrow, new Date(t.fajr.getTime() + 60_000)).name).toBe('dhuhr');
    expect(nextPrayer(t, tomorrow, new Date(t.isha.getTime() + 60_000))).toEqual({ name: 'fajr', time: tomorrow });
  });

  it('gives the Qibla bearing along the great circle', () => {
    expect(qiblaBearing({ lat: 40.7128, lng: -74.0059 })).toBeCloseTo(58.48, 1);
    expect(qiblaBearing({ lat: 30.0444, lng: 31.2357 })).toBeCloseTo(136.1, 0);
  });
});
