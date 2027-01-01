import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { QuranService } from '@shared/service/integration/quran/quran.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber, surahName } from '@shared/utils/quran-text';

/** A numeric reference, separate from the API answer. */
export interface AyahReference {
  /** One-based surah number. */
  readonly surah: number;
  /** One-based ayah number within the surah. */
  readonly ayah: number;
}

/** One independent Quran reference. A failed request leaves the reference and the reader link in place. */
@Component({
  selector: 'tj-why-ayah',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink],
  host: { class: 'block border-t border-border py-4' },
  template: `
    @if (ayah.isPending()) {
      <p role="status">{{ 'common.loading' | translate }}</p>
    } @else if (ayah.isLoadingError()) {
      <tj-load-error [requests]="[ayah]" />
    } @else if (!matches()) {
      <p role="status">{{ 'about.unreachable' | translate }}</p>
    } @else {
      <div class="font-quran text-center text-[1.6rem] leading-[2.3] text-ink" lang="ar" dir="rtl">{{ ayah.data()?.text }}</div>
    }
    <div class="flex flex-wrap items-center justify-between gap-2 text-[.85rem] text-muted">
      <span>{{ name() }} <bdi dir="ltr">{{ number() }}</bdi></span>
      <a class="inline-flex min-h-11 items-center font-bold text-primary hover:underline"
        [routerLink]="['/', lang(), 'quran', reference().surah]" [queryParams]="{ ayah: reference().ayah, tafsir: 1 }">
        {{ 'd6_open_tafsir' | translate }}
      </a>
    </div>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WhyAyahComponent {
  /** Just the surah and ayah numbers from the approved design. */
  readonly reference = input.required<AyahReference>();

  /** Language for the surah name and reader link. */
  private readonly settings = inject(SettingsService);

  /** Current language code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Reads the same text as the reader from the single-ayah endpoint. */
  private readonly quran = inject(QuranService);

  /** Reuse the cached index across all references. */
  private readonly surahs = injectQuery(() => ({
    queryKey: ['surahs', this.lang()],
    queryFn: () => this.quran.getSurahs(),
    staleTime: Infinity,
  }));

  /** Each request captures its own reference, even during fast navigation. */
  protected readonly ayah = injectQuery(() => {
    const { surah, ayah } = this.reference();
    return {
      queryKey: ['ayah', surah, ayah],
      queryFn: () => this.quran.getAyah(surah, ayah),
      staleTime: Infinity,
    };
  });

  /** Never present a cached or unexpected answer as a different ayah. */
  protected readonly matches = computed(() => {
    const data = this.ayah.data();
    return data?.surahNumber === this.reference().surah && data.number === this.reference().ayah && !!data.text;
  });

  /** The name is optional while the index is loading. */
  protected readonly name = computed(() => {
    const entry = this.surahs.data()?.find((s) => s.number === this.reference().surah);
    return entry ? surahName(entry, this.lang()) : '';
  });

  /** Keep both numbers visible, even on failure. */
  protected readonly number = computed(() =>
    localNumber(this.reference().surah, this.lang()) + ':' + localNumber(this.reference().ayah, this.lang()),
  );
}
