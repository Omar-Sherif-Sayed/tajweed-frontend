import { afterNextRender, ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { DtoHadithCategory } from '@shared/schema/response/hadith';
import { addDays, HijriService } from '@shared/service/hijri.service';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { SettingsService } from '@shared/service/settings.service';
import { NextBlessedDay, nextBlessedDays } from '@shared/utils/islamic-days';
import { localNumber } from '@shared/utils/quran-text';
import { intlLocale } from '@shared/utils/digits';

/**
 * The blessed days (F35, design 3): Ramadan and its last ten nights, the two Eids, the first ten days of Dhul-Hijjah,
 * the day of Arafah, Ashura, the white days, Mondays and Thursdays, and Friday — each with its next date in the Umm
 * al-Qura calendar (with the visitor's adjustment, F27) and a link to the hadiths HadeethEnc gathers for it. Computed in
 * the browser; no reminder of any kind.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-islamic-days',
  imports: [TranslatePipe, RouterLink],
  templateUrl: './islamic-days.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IslamicDaysComponent {
  /** The Hijri calendar and its adjustment. */
  private readonly hijri = inject(HijriService);

  /** The hadiths. */
  private readonly hadith = inject(HadithService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** Today, in the browser only (the dates depend on the visitor's own day). */
  private readonly today = signal<Date | null>(null);

  /** HadeethEnc's categories, for their titles. */
  protected readonly categories = injectQuery(() => ({
    queryKey: ['hadith-categories', this.settings.preferences().lang],
    queryFn: () => this.hadith.getCategories(),
    staleTime: 60 * 60 * 1000,
  }));

  /** Every blessed day with its next date. */
  protected readonly days = computed<NextBlessedDay[]>(() => {
    const t = this.today();
    return t ? nextBlessedDays(t, this.hijri.adjustment()) : [];
  });

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Sets today once the page is in the browser. */
  constructor() {
    afterNextRender(() => this.today.set(new Date()));
  }

  /**
   * A category as HadeethEnc names it; one without a hadith is left out, its page would be empty.
   *
   * @param id the category
   * @returns the category, or `undefined` when it is empty or the list has not arrived
   */
  protected category(id: number): DtoHadithCategory | undefined {
    return this.categories.data()?.categories.find((c) => c.id === id && c.hadithCount > 0);
  }

  /**
   * A date in the interface language: the Gregorian day and the (adjusted) Hijri day.
   *
   * @param d the day
   * @returns both dates
   */
  protected dates(d: NextBlessedDay): string {
    const lang = this.lang();
    const greg = new Intl.DateTimeFormat(intlLocale(lang), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d.date);
    const hijri = new Intl.DateTimeFormat(intlLocale(lang, 'islamic-umalqura'), { day: 'numeric', month: 'long', year: 'numeric' }).format(
      addDays(d.date, this.hijri.adjustment()),
    );
    return `${hijri} · ${greg}`;
  }

  /**
   * How far a day is, in the interface language's own words and grammar (the platform's relative-time format:
   * «اليوم», «غدًا», «بعد ٥ أيام», "in 5 days").
   *
   * @param days days from today
   * @returns the phrase
   */
  protected relative(days: number): string {
    return new Intl.RelativeTimeFormat(intlLocale(this.lang()), { numeric: 'auto' }).format(days, 'day');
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
