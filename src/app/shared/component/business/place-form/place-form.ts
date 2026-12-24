import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ButtonComponent } from '@shared/component/general/button/button';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';
import { PrayerSettings } from '@shared/service/prayer/prayer-settings.service';

/**
 * The visitor's place, for the prayer times and the Qibla: «use my location» (the browser asks the visitor), or the
 * latitude and longitude typed. Kept on the device; never sent anywhere (AGENTS.md §8.5).
 */
@Component({
  selector: 'tj-place-form',
  host: { class: 'block' },
  imports: [TranslatePipe, ButtonComponent, TextFieldComponent],
  template: `
    <div class="flex flex-wrap items-end gap-x-6 gap-y-3 border-b border-border pb-6 text-sm">
      <tj-button variant="filled" (pressed)="prayer.locate()">
        {{ 'prayer.useLocation' | translate }}
      </tj-button>
      <form class="flex min-w-0 flex-wrap items-end gap-3" (submit)="$event.preventDefault(); save()">
        <label class="min-w-0 grow basis-36 sm:max-w-48">
          <span class="mb-1 block text-muted">{{ 'prayer.latitude' | translate }}</span>
          <tj-text-field
            type="number"
            step="any"
            min="-90"
            max="90"
            dir="ltr"
            class="w-full"
            [label]="'prayer.latitude' | translate"
            [value]="lat()"
            (valueChange)="lat.set($event)"
          />
        </label>
        <label class="min-w-0 grow basis-36 sm:max-w-48">
          <span class="mb-1 block text-muted">{{ 'prayer.longitude' | translate }}</span>
          <tj-text-field
            type="number"
            step="any"
            min="-180"
            max="180"
            dir="ltr"
            class="w-full"
            [label]="'prayer.longitude' | translate"
            [value]="lng()"
            (valueChange)="lng.set($event)"
          />
        </label>
        <tj-button type="submit">{{ 'quran.go' | translate }}</tj-button>
      </form>
      @if (prayer.problem() || !prayer.place()) {
        <p class="w-full text-muted" role="status">{{ 'prayer.noLocation' | translate }}</p>
      }
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PlaceFormComponent {
  /** The place and settings. */
  protected readonly prayer = inject(PrayerSettings);

  /** The latitude typed. */
  protected readonly lat = signal(String(this.prayer.place()?.lat ?? ''));

  /** The longitude typed. */
  protected readonly lng = signal(String(this.prayer.place()?.lng ?? ''));

  /** Shows the place found by «use my location» in the two boxes. */
  constructor() {
    effect(() => {
      const place = this.prayer.place();
      if (place) {
        this.lat.set(String(place.lat));
        this.lng.set(String(place.lng));
      }
    });
  }

  /** Uses the typed place, when it is a valid one. */
  protected save(): void {
    const lat = Number(this.lat());
    const lng = Number(this.lng());
    if (this.lat() !== '' && this.lng() !== '' && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      this.prayer.setPlace({ lat, lng });
    }
  }
}
