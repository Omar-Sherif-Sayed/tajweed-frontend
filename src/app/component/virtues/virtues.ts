import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { AdhkarTextComponent } from '@shared/component/business/adhkar-text/adhkar-text';
import { TextToolbarComponent } from '@shared/component/business/text-toolbar/text-toolbar';
import { TashkeelPipe } from '@shared/pipes/tashkeel.pipe';
import { DtoAdhkarSource, DtoAdhkarVirtue } from '@shared/schema/response/adhkar';
import { DtoHadithCategory } from '@shared/schema/response/hadith';
import { AdhkarService } from '@shared/service/integration/adhkar/adhkar.service';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { SettingsService } from '@shared/service/settings.service';
import { TextDisplayService } from '@shared/service/text-display.service';
import { adhkarPlainText } from '@shared/utils/adhkar-text';
import { localNumber, mushafNumber } from '@shared/utils/quran-text';
import { isAuthentic, VIRTUE_CATEGORIES } from '@shared/utils/virtues';
import { ChoiceComponent } from '@shared/component/general/choice/choice';

/** The most hadiths a virtue category holds (HadeethEnc, 2026-11-29: 41), so one page lists it all. */
const PAGE_SIZE = 100;

/**
 * The virtues (F29, design 3) — the virtue of the Quran and its surahs, of prayer, fasting, Zakat, Hajj, dhikr and good
 * deeds, from HadeethEnc's own categories (its permission of 2026-11-22). Each hadith is listed with its grade as
 * HadeethEnc states it, and only those graded sahih or hasan (AGENTS.md F29); the hadith opens in full on the hadith
 * screen, with its explanation and HadeethEnc's credit. Then the virtues «حصن المسلم» states (the author, 2026-12-07:
 * «لو لقيت أي فضل فيه حطه في قسم الفضائل») — «فضل الذكر» piece by piece with its takhrij, the chapters on a virtue,
 * and the footnotes that state a dhikr's virtue — each in the book's words, with a link to its dhikr, and the text
 * tools (tashkeel, size, copy, share, print).
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-virtues',
  imports: [TranslatePipe, RouterLink, AdhkarTextComponent, TextToolbarComponent, TashkeelPipe, ChoiceComponent],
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

  /** How the visitor reads the texts: the tashkeel and the size. */
  protected readonly display = inject(TextDisplayService);

  /** Whether the virtues show their tashkeel. */
  protected readonly shown = computed(() => this.display.shown('virtues'));

  /**
   * A virtue as copied or shared: the book's words with the Tanzil words of its passages.
   *
   * @param v the virtue
   * @returns plain text
   */
  protected copyText(v: DtoAdhkarVirtue): string {
    return adhkarPlainText(v.body);
  }

  /**
   * The source under a copied virtue: its part of the book, the book, and the book's takhrij.
   *
   * @param v the virtue
   * @param source the book
   * @returns the source lines
   */
  protected copySource(v: DtoAdhkarVirtue, source: DtoAdhkarSource): string {
    const notes = v.body.footnotes.map((f, i) => `(${mushafNumber(i + 1)}) ${f.text}`);
    return [`${v.chapterTitle} — «${source.title}» — ${source.author}`, ...notes].join('\n');
  }
}
