import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { TextToolbarComponent } from '@shared/component/business/text-toolbar/text-toolbar';
import { TashkeelPipe } from '@shared/pipes/tashkeel.pipe';
import { DtoHadithText } from '@shared/schema/response/hadith';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { describePage } from '@shared/service/page-head.service';
import { SettingsService } from '@shared/service/settings.service';
import { TextDisplayService } from '@shared/service/text-display.service';
import { reportLink } from '@shared/utils/quran-text';

/**
 * One hadith (F13) — everything as HadeethEnc publishes it, nothing shortened or reworded: the text, who reported it,
 * the grade (never apart from the hadith), the explanation, the benefits, the word meanings and the reference; the
 * Arabic always, and the visitor's language beside it when HadeethEnc publishes it (otherwise the Arabic with a note —
 * AGENTS.md §6.10); HadeethEnc named with a link to the hadith's page (their condition). Each text has
 * its text tools (size, copy, share, print; the tashkeel switch waits for the Quran in it to be marked).
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-hadith-detail',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink, TextToolbarComponent, TashkeelPipe],
  templateUrl: './hadith-detail.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HadithDetailComponent {
  /** The hadith's id, from the route (`/hadith/:id`). */
  readonly id = input.required<string>();

  /** The encyclopedia. */
  private readonly hadith = inject(HadithService);

  /** The interface language. */
  protected readonly settings = inject(SettingsService);

  /** The hadith. */
  protected readonly data = injectQuery(() => ({
    queryKey: ['hadith', Number(this.id()), this.settings.preferences().lang],
    queryFn: () => this.hadith.getHadith(Number(this.id())),
    staleTime: 60 * 60 * 1000,
  }));

  /** The texts to show: the Arabic, then the translation when there is one. */
  protected readonly texts = computed(() => {
    const d = this.data.data();
    return d ? [d.arabic, ...(d.translation ? [d.translation] : [])] : [];
  });

  /** Whether a translation was expected but HadeethEnc has none in this language. */
  protected readonly arabicOnly = computed(() => this.settings.preferences().lang !== 'ar' && !!this.data.data() && !this.data.data()!.translation);

  /** The link that reports a mistake in this hadith. */
  protected readonly report = computed(() => reportLink(`Hadith ${this.id()}`));

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** How the visitor reads the texts: the tashkeel and the size. */
  protected readonly display = inject(TextDisplayService);

  /** Gives the page its title and its answer to an address that does not exist. */
  constructor() {
    describePage({ name: () => (this.data.data()?.translation ?? this.data.data()?.arabic)?.title, error: () => this.data.error() });
  }

  /**
   * Whether a text keeps its tashkeel: a translation always does (the switch is about the Arabic); the Arabic follows
   * the hadith section's switch.
   *
   * @param language the text's language
   * @returns whether the marks are shown
   */
  protected marks(language: string): boolean {
    return language !== 'ar' || this.display.shown('hadith');
  }

  /**
   * A text as copied or shared: its intro and the hadith, as HadeethEnc gives them.
   *
   * @param t the text
   * @returns plain text
   */
  protected copyText(t: DtoHadithText): string {
    const intro = t.hadeethIntro?.trim();
    return intro && !t.hadeeth.startsWith(intro) ? `${intro}\n${t.hadeeth}` : t.hadeeth;
  }

  /**
   * The source under a copied hadith: its grade, who reported it and HadeethEnc's page.
   *
   * @param t the text
   * @param url the hadith's page on HadeethEnc
   * @returns the source lines
   */
  protected copySource(t: DtoHadithText, url: string): string {
    return [t.grade, t.attribution, url].filter(Boolean).join('\n');
  }
}
