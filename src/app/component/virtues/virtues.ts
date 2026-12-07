import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { AdhkarTextComponent } from '@shared/component/business/adhkar-text/adhkar-text';
import { DtoHadithCategory } from '@shared/schema/response/hadith';
import { AdhkarService } from '@shared/service/integration/adhkar/adhkar.service';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { isAuthentic, VIRTUE_CATEGORIES } from '@shared/utils/virtues';

/** The most hadiths a virtue category holds (HadeethEnc, 2026-11-29: 41), so one page lists it all. */
const PAGE_SIZE = 100;

/**
 * The virtues (F29, design 3) — the virtue of the Quran and its surahs, of prayer, fasting, Zakat, Hajj, dhikr and good
 * deeds, from HadeethEnc's own categories (its permission of 2026-11-22). Each hadith is listed with its grade as
 * HadeethEnc states it, and only those graded sahih or hasan (AGENTS.md F29); the hadith opens in full on the hadith
 * screen, with its explanation and HadeethEnc's credit. Then the virtues «حصن المسلم» states (the author, 2026-12-07:
 * «لو لقيت أي فضل فيه حطه في قسم الفضائل») — «فضل الذكر» piece by piece with its takhrij, the chapters on a virtue,
 * and the footnotes that state a dhikr's virtue — each in the book's words, with a link to its dhikr.
 */
@Component({
  selector: 'tj-virtues',
  imports: [TranslatePipe, RouterLink, AdhkarTextComponent],
  templateUrl: './virtues.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VirtuesComponent {
  /** The hadiths. */
  private readonly hadith = inject(HadithService);

  /** «حصن المسلم». */
  private readonly adhkar = inject(AdhkarService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The category opened. */
  protected readonly openId = signal<number | null>(null);

  /** HadeethEnc's categories, for the titles in the interface language. */
  protected readonly categories = injectQuery(() => ({
    queryKey: ['hadith-categories', this.settings.preferences().lang],
    queryFn: () => this.hadith.getCategories(),
    staleTime: 60 * 60 * 1000,
  }));

  /** The virtues «حصن المسلم» states. */
  protected readonly hisn = injectQuery(() => ({
    queryKey: ['adhkar-virtues'],
    queryFn: () => this.adhkar.getVirtues(),
    staleTime: 24 * 60 * 60 * 1000,
  }));

  /** The virtue categories, in their order, as HadeethEnc names them. */
  protected readonly virtues = computed<DtoHadithCategory[]>(() => {
    const all = this.categories.data()?.categories ?? [];
    return VIRTUE_CATEGORIES.map((id) => all.find((c) => c.id === id)).filter((c): c is DtoHadithCategory => !!c);
  });

  /** The hadiths of the category opened. */
  protected readonly hadiths = injectQuery(() => ({
    queryKey: ['hadith-list-all', this.openId(), this.settings.preferences().lang],
    queryFn: () => this.hadith.getCategoryHadiths(this.openId()!, 0, PAGE_SIZE),
    enabled: this.openId() !== null,
    staleTime: 60 * 60 * 1000,
  }));

  /** The authentic hadiths of the category opened. */
  protected readonly authentic = computed(() => (this.hadiths.data()?.hadiths ?? []).filter((h) => isAuthentic(h.grade)));

  /** How many were left out as not sahih or hasan. */
  protected readonly leftOut = computed(() => (this.hadiths.data()?.hadiths.length ?? 0) - this.authentic().length);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /**
   * Opens a category, or closes it when it is open.
   *
   * @param id the category
   */
  protected toggle(id: number): void {
    this.openId.update((o) => (o === id ? null : id));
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
