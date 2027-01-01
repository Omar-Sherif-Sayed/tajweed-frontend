import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { HadithCardComponent } from '@component/hadith/hadith-card';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { LifeService } from '@shared/service/integration/life/life.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { plainText } from '@shared/utils/tashkeel';
import { CaliphBandComponent } from './caliph-band';
import { honorific, wordsBetween } from './life-texts';

/** The Rightly Guided Caliphs (F22): the hadith of the thirty years, the line of their years in the words of Safina, and the four names. */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-caliphs',
  imports: [LoadErrorComponent, RouterLink, TranslatePipe, CaliphBandComponent, HadithCardComponent],
  templateUrl: './caliphs.html',
  styleUrl: './caliphs.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CaliphsComponent {
  /** The Lives. */
  private readonly service = inject(LifeService);

  /** The part. */
  protected readonly data = injectQuery(() => ({
    queryKey: ['lives', 'companions'],
    queryFn: () => this.service.getPart('companions'),
    staleTime: 60 * 60 * 1000,
  }));

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The four, in their order. */
  protected readonly caliphs = computed(() => (this.data.data()?.part.lives ?? []).filter((l) => l.groups.includes('caliphs')));

  /** The hadiths of the page. */
  protected readonly hadiths = computed(() => (this.data.data()?.hadiths ?? []).filter((h) => h.group === 'caliphs').map((h) => h.hadith));

  /** The words the lengths of the line are from, with the hadith they stand in; or null. */
  protected readonly years = computed(() =>
    this.hadiths()
      .map((hit) => ({ hit, words: wordsBetween(plainText(hit.hadith.texts.find((t) => t.language === 'ar')?.body ?? ''), 'أمسك عليك', 'وعلي كذا') }))
      .find((h) => h.words) ?? null,
  );

  /** The words said after a Companion's name. */
  protected readonly honorific = honorific;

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
