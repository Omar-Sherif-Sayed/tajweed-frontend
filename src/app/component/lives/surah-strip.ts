import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { languageOf } from '@shared/constants/languages';
import { DtoTopicSurah } from '@shared/schema/response/topic';
import { SettingsService } from '@shared/service/settings.service';

/** The mushaf as one line, a mark at each surah that names someone, from the side the interface is written from. A drawing only: the numbers stand beside it. */
@Component({
  host: { 'aria-hidden': 'true' },
  selector: 'tj-surah-strip',
  template: `<svg viewBox="0 0 1140 26" preserveAspectRatio="none"><rect class="line" y="12.4" width="1140" height="1.2" />@for (x of marks(); track x) {<rect y="2" width="9" height="22" [attr.x]="x" />}</svg>`,
  styles: ':host, svg { display: block; width: 100%; } svg { height: 26px; } rect { fill: var(--t-dot); } .line { fill: var(--t-border); }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SurahStripComponent {
  /** The surahs. */
  readonly surahs = input.required<readonly DtoTopicSurah[]>();

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** Where the marks stand. */
  protected readonly marks = computed(() => {
    const rtl = languageOf(this.settings.preferences().lang)?.dir === 'rtl';
    return this.surahs().map((s) => (rtl ? 114 - s.surah : s.surah - 1) * 10);
  });
}
