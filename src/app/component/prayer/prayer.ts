import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { SelectComponent, SelectOption } from '@shared/component/general/select/select';
import { TranslatePipe } from '@ngx-translate/core';
import { PlaceFormComponent } from '@shared/component/business/place-form/place-form';
import { METHOD_IDS, methodSource } from '@shared/service/prayer/prayer-calc';
import { PrayerSettings } from '@shared/service/prayer/prayer-settings.service';
import { PrayerSchedule } from '@shared/service/prayer/prayer-schedule.service';

/**
 * Prayer times (F8) and the last third of the night (F36), calculated on the device with the Adhan library from the
 * visitor's place — never sent to the backend (AGENTS.md §8.5). The method is the country's official one where it
 * has been read from its timetable (`P2-D1`), otherwise the Muslim World League's and the screen says so; the visitor
 * can choose another method and the Asr school. The adhan (F9) waits for the muezzins' recordings.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-prayer',
  imports: [TranslatePipe, PlaceFormComponent, SelectComponent],
  templateUrl: './prayer.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrayerComponent {
  /** The place and settings. */
  protected readonly prayer = inject(PrayerSettings);

  /** The same local timetable as the home. */
  protected readonly schedule = inject(PrayerSchedule);

  /** The methods, for the picker. */
  protected readonly methods = METHOD_IDS;

  /** The picker's choices: the country's default first (an empty value, marked ✓), then every method. */
  protected readonly methodOptions = computed<SelectOption[]>(() => [
    { value: '', label: 'prayer.method' + this.prayer.defaultMethod().id, suffix: ' ✓' },
    ...METHOD_IDS.map((id) => ({ value: id, label: 'prayer.method' + id })),
  ]);

  /** The two times of Asr. */
  protected readonly schoolOptions: readonly SelectOption[] = [
    { value: 'standard', label: 'prayer.asrStandard' },
    { value: 'hanafi', label: 'prayer.asrHanafi' },
  ];

  /** The source of the method in use. */
  protected readonly source = computed(() => methodSource(this.prayer.method()));

  /**
   * Chooses the method from the picker (an empty value = the country's default).
   *
   * @param value the picker's value
   */
  protected chooseMethod(value: string | number): void {
    this.prayer.chooseMethod(value === '' ? null : String(value));
  }
}
