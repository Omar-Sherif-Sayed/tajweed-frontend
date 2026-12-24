import { ChangeDetectionStrategy, Component, inject, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { ChoiceComponent } from '@shared/component/general/choice/choice';
import { IconComponent } from '@shared/component/general/icon/icon';
import { SettingsService } from '@shared/service/settings.service';

/** The same day and night choices on first launch and in Settings. Only the parent decides when to save. */
@Component({
  selector: 'tj-theme-chips',
  imports: [ChoiceComponent, IconComponent, TranslatePipe],
  host: { class: 'contents' },
  template: `
    @for (night of [false, true]; track night) {
      <tj-choice look="design-chip" [framed]="false" [selected]="settings.preferences().night === night"
        (pressed)="changed.emit(night)">
        <tj-icon [name]="night ? 'moon' : 'sun'" class="size-[18px]" />
        {{ (night ? 'firstLaunch.night' : 'firstLaunch.day') | translate }}
      </tj-choice>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemeChipsComponent {
  /** The current theme. */
  protected readonly settings = inject(SettingsService);

  /** True for night, false for day. */
  readonly changed = output<boolean>();
}
