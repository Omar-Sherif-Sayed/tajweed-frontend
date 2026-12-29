import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DtoLifeSummary } from '@shared/schema/response/life';
import { SettingsService } from '@shared/service/settings.service';
import { localDuration } from '@shared/utils/digits';
import { CALIPH_NAMES, CALIPH_YEARS } from './life-texts';

/** The years of the caliphate after the Prophet ﷺ, by the hadith. */
const THIRTY = 30;

/** The thirty years of the Rightly Guided Caliphs as one line, its lengths from the words of Safina in Sunan Abi Dawud (4646). */
@Component({
  selector: 'tj-caliph-band',
  imports: [RouterLink],
  templateUrl: './caliph-band.html',
  styleUrl: './caliph-band.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CaliphBandComponent {
  /** The caliphs, in their order. */
  readonly caliphs = input.required<readonly DtoLifeSummary[]>();

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Their parts of the line; the last is what is left of the thirty years. */
  protected readonly parts = computed(() => {
    const said = CALIPH_YEARS.reduce<number>((n, y) => n + (y ?? 0), 0);
    return this.caliphs().map((c, i) => {
      const years = CALIPH_YEARS[i] ?? null;
      return { code: c.code, name: CALIPH_NAMES[c.code] ?? c.nameAr, length: years ?? THIRTY - said, years: years && localDuration(years, 'year', this.lang()) };
    });
  });
}
