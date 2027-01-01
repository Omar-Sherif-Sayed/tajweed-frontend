import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { ButtonComponent } from '@shared/component/general/button/button';
import { TashkeelPipe } from '@shared/pipes/tashkeel.pipe';
import { DtoHadithExplanation } from '@shared/schema/response/hadith';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { SettingsService } from '@shared/service/settings.service';
import { TextDisplayService } from '@shared/service/text-display.service';
import { localNumber } from '@shared/utils/quran-text';

/** The length above which a book opens with its first lines. */
const LONG = 700;

/** The languages written from right to left. */
const RIGHT_TO_LEFT = new Set(['ar', 'ur', 'fa', 'ps']);

/**
 * What the books say of a hadith (F13): a closed button under it; opened, each book apart, with its title, its author and the
 * page of every passage, exactly as its book has it. A long one opens with its first lines, the rest at the visitor's press.
 * Asked for only when opened.
 */
@Component({
  selector: 'tj-hadith-explanations',
  imports: [LoadErrorComponent, TranslatePipe, ButtonComponent, TashkeelPipe],
  templateUrl: './hadith-explanations.html',
  styleUrl: './hadith-explanations.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HadithExplanationsComponent {
  /** The key the hadith gives. */
  readonly key = input.required<number>();

  /** The books. */
  private readonly hadith = inject(HadithService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** How the visitor reads the texts: the tashkeel and the size. */
  protected readonly display = inject(TextDisplayService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Whether they are shown; another hadith starts closed. */
  protected readonly open = linkedSignal<number, boolean>({ source: () => this.key(), computation: () => false });

  /** The books shown whole; another hadith starts with none. */
  protected readonly whole = linkedSignal<number, ReadonlySet<string>>({ source: () => this.key(), computation: () => new Set() });

  /** The explanations, asked for when opened. */
  protected readonly data = injectQuery(() => ({
    queryKey: ['hadith-explanations', this.key(), this.lang()],
    queryFn: () => this.hadith.getExplanations(this.key()),
    enabled: this.open(),
    staleTime: 60 * 60 * 1000,
  }));

  /**
   * Whether a book shows its first lines only.
   *
   * @param e the book
   * @param index its place in the list: HadeethEnc may give two
   * @returns whether it is folded
   */
  protected folded(e: DtoHadithExplanation, index: number): boolean {
    return e.passages.reduce((n, p) => n + p.text.length, 0) > LONG && !this.whole().has(e.code + index);
  }

  /**
   * Shows a book whole.
   *
   * @param e the book
   * @param index its place in the list
   */
  protected unfold(e: DtoHadithExplanation, index: number): void {
    this.whole.update((codes) => new Set([...codes, e.code + index]));
  }

  /**
   * Whether a text keeps its tashkeel: only the Arabic follows the hadith section's switch.
   *
   * @param language the text's language
   * @returns whether the marks are shown
   */
  protected marks(language: string): boolean {
    return language !== 'ar' || this.display.shown('hadith');
  }

  /**
   * The side a text begins from.
   *
   * @param language its language
   * @returns its direction
   */
  protected dir(language: string): 'rtl' | 'ltr' {
    return RIGHT_TO_LEFT.has(language) ? 'rtl' : 'ltr';
  }

  /**
   * A number in the interface's digits.
   *
   * @param n the number
   * @returns the digits
   */
  protected num(n: number): string {
    return localNumber(n, this.lang());
  }
}
