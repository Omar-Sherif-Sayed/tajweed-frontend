import { hijriDay } from '@shared/service/hijri.service';
import { nextBlessedDays } from './islamic-days';

/** The blessed days' dates — F35, on the platform's Umm al-Qura calendar. */
describe('blessed days', () => {
  const today = new Date(2026, 10, 29, 12);
  const days = nextBlessedDays(today, 0);
  const of = (kind: string) => days.find((d) => d.rule.kind === kind);

  it('finds a next date for every day within a year', () => {
    expect(days.length).toBe(10);
    for (const d of days) {
      expect(d.inDays).toBeGreaterThanOrEqual(0);
      expect(d.inDays).toBeLessThan(400);
    }
  });

  it('puts each yearly day on its Hijri month and day', () => {
    expect(of('ramadan')?.hijri).toMatchObject({ month: 9, day: 1 });
    expect(of('eidFitr')?.hijri).toMatchObject({ month: 10, day: 1 });
    expect(of('arafah')?.hijri).toMatchObject({ month: 12, day: 9 });
    expect(of('eidAdha')?.hijri).toMatchObject({ month: 12, day: 10 });
    expect(of('ashura')?.hijri).toMatchObject({ month: 1, day: 10 });
    expect(of('whiteDays')?.hijri.day).toBe(13);
    expect(of('arafah')!.inDays + 1).toBe(of('eidAdha')!.inDays);
  });

  it('gives the weekly days on their weekdays', () => {
    expect([1, 4]).toContain(of('mondayThursday')?.date.getDay());
    expect(of('friday')?.date.getDay()).toBe(5);
  });

  it('moves the Hijri dates with the visitor’s adjustment', () => {
    const plusOne = nextBlessedDays(today, 1).find((d) => d.rule.kind === 'ramadan')!;
    expect(plusOne.inDays).toBe(of('ramadan')!.inDays - 1);
    expect(hijriDay(new Date(plusOne.date.getTime() + 86_400_000))).toMatchObject({ month: 9, day: 1 });
  });
});
