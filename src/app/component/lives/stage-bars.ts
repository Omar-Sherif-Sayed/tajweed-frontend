import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { DtoLifeGroup } from '@shared/schema/response/life';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { injectGroupNames, stageChapters } from './life-texts';

/** The stages of the Seerah as columns: a column is as high as the number of the chapters of Ibn Hisham in the stage, and leads to it. */
@Component({
  selector: 'tj-stage-bars',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './stage-bars.html',
  styleUrl: './stage-bars.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StageBarsComponent {
  /** The stages. */
  readonly stages = input.required<readonly DtoLifeGroup[]>();

  /** The height of the highest column, in pixels. */
  readonly height = input(72);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The groups' names. */
  private readonly names = injectGroupNames();

  /** The columns. */
  protected readonly columns = computed(() => {
    const most = Math.max(1, ...this.stages().map(stageChapters));
    return this.stages().map((s) => ({
      code: s.code,
      name: this.names.whole(s),
      short: this.names.short(s),
      chapters: stageChapters(s),
      height: 8 + (stageChapters(s) / most) * (this.height() - 8),
    }));
  });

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
