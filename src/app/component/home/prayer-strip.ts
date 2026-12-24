import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { IconComponent } from '@shared/component/general/icon/icon';
import { PrayerSchedule } from '@shared/service/prayer/prayer-schedule.service';
import { SettingsService } from '@shared/service/settings.service';

/** Six labelled stops on a schematic sun path. Sunrise is shown but never counted as a prayer. */
@Component({
  selector: 'tj-prayer-strip',
  imports: [IconComponent, RouterLink, TranslatePipe],
  templateUrl: './prayer-strip.html',
  styleUrl: './prayer-strip.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrayerStripComponent {
  /** Local times shared with the prayer page. */
  protected readonly schedule = inject(PrayerSchedule);

  /** The visitor's preferences. */
  private readonly settings = inject(SettingsService);

  /** The prayer page in this language. */
  protected readonly link = computed(() => ['/', this.settings.preferences().lang, 'prayer']);

  /** Align the circles with the six equal columns, preserving the locale's day period order. */
  protected readonly stops = computed(() => {
    const today = this.schedule.today();
    if (!today) return [];
    return this.schedule.names.map((name, index) => ({
      name,
      x: (2 * index + 1) * 100 / 12 + '%',
      y: [82, 59, 18, 29, 59, 82][index] + '%',
      parts: this.schedule.formatter().formatToParts(today[name]),
    }));
  });
}
