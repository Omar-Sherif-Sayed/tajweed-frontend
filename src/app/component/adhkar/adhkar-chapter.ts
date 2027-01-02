import { isPlatformBrowser } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, PLATFORM_ID, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { BookTextComponent } from '@shared/component/business/book-text/book-text';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { TextToolbarComponent } from '@shared/component/business/text-toolbar/text-toolbar';
import { TashkeelPipe } from '@shared/pipes/tashkeel.pipe';
import { DtoAdhkarChapter, DtoDhikr } from '@shared/schema/response/adhkar';
import { AdhkarService } from '@shared/service/integration/adhkar/adhkar.service';
import { describePage } from '@shared/service/page-head.service';
import { SettingsService } from '@shared/service/settings.service';
import { TextDisplayService } from '@shared/service/text-display.service';
import { bookPlainText } from '@shared/utils/book-text';
import { localNumber, mushafNumber } from '@shared/utils/quran-text';
import { isMarked } from '@shared/utils/tashkeel';
import { ButtonComponent } from '@shared/component/general/button/button';
import { ChoiceComponent } from '@shared/component/general/choice/choice';

/** How long the finished dhikr stays before the next one opens, in milliseconds. */
const NEXT_DELAY = 450;

/**
 * One chapter of «حصن المسلم» (F12, design 3, like the Hisn al-Muslim application): its own text where it has one, then
 * one dhikr at a time with its count in the book's words, its takhrij, its page in the author's copy and its page on
 * sunnah.com; a counter at the bottom counts the dhikr down and opens the next by itself (F24 — the author,
 * 2026-11-20). The count lives on the page only; nothing is kept and nothing reminds. Above the dhikr, the text tools:
 * the section's tashkeel switch, the text size, copy, share and print.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-adhkar-chapter',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink, BookTextComponent, TextToolbarComponent, TashkeelPipe, ButtonComponent, ChoiceComponent],
  templateUrl: './adhkar-chapter.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdhkarChapterComponent {
  /** Whether the title has its tashkeel, and needs more room between its lines. */
  protected readonly isMarked = isMarked;

  /** The chapter's number, from the address. */
  readonly chapter = input.required<string>();

  /** The book's number of the dhikr to open first (`?d=`), from a virtue's link. */
  readonly d = input<string | undefined>();

  /** The adhkar. */
  private readonly adhkar = inject(AdhkarService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** How the visitor reads the texts: the tashkeel and the size. */
  protected readonly display = inject(TextDisplayService);

  /** Whether the adhkar show their tashkeel. */
  protected readonly shown = computed(() => this.display.shown('adhkar'));

  /** Whether the page runs in a browser (for the vibration and the timer). */
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** The chapter's number. */
  protected readonly number = computed(() => Number(this.chapter()));

  /** The chapter. */
  protected readonly data = injectQuery(() => ({
    queryKey: ['adhkar-chapter', this.number()],
    queryFn: () => this.adhkar.getChapter(this.number()),
    staleTime: 24 * 60 * 60 * 1000,
  }));

  /** The place of the dhikr shown, from 0. */
  protected readonly index = signal(0);

  /** How many times are left of the dhikr shown. */
  protected readonly left = signal(1);

  /** Whether every dhikr of the chapter has been counted. */
  protected readonly finished = signal(false);

  /** The dhikr shown. */
  protected readonly dhikr = computed<DtoDhikr | null>(() => this.data.data()?.items[this.index()] ?? null);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Opens the dhikr asked for, or the first, whenever the chapter arrives. */
  constructor() {
    describePage({ name: () => this.data.data()?.title, error: () => this.data.error() });
    effect(() => {
      const items = this.data.data()?.items;
      const wanted = Number(this.d());
      untracked(() => {
        const at = items ? items.findIndex((i) => i.number === wanted) : -1;
        this.open(at >= 0 ? at : 0);
      });
    });
  }

  /**
   * Opens a dhikr and starts its count.
   *
   * @param i its place, from 0
   */
  protected open(i: number): void {
    const items = this.data.data()?.items ?? [];
    const at = Math.max(0, Math.min(i, items.length - 1));
    this.index.set(at);
    this.left.set(items[at]?.repeatCount ?? 1);
    this.finished.set(false);
  }

  /** Counts one; when the dhikr is done, vibrates briefly and opens the next. */
  protected tap(): void {
    if (this.left() <= 0) {
      return;
    }
    const left = this.left() - 1;
    this.left.set(left);
    if (left > 0) {
      return;
    }
    if (this.browser && 'vibrate' in navigator) {
      navigator.vibrate(120);
    }
    const items = this.data.data()?.items ?? [];
    const at = this.index();
    if (at + 1 >= items.length) {
      this.finished.set(true);
      return;
    }
    if (this.browser) {
      setTimeout(() => {
        if (this.index() === at && this.left() === 0) {
          this.open(at + 1);
        }
      }, NEXT_DELAY);
    }
  }

  /**
   * A dhikr as copied or shared: its words with the Tanzil words of its passages, and its count.
   *
   * @param x the dhikr
   * @returns plain text
   */
  protected copyText(x: DtoDhikr): string {
    return bookPlainText(x.body) + (x.repeatText ? `\n«${x.repeatText}»` : '');
  }

  /**
   * The source under a copied dhikr: the book, the dhikr's number and page, and the book's takhrij.
   *
   * @param c the chapter
   * @param x the dhikr
   * @returns the source lines
   */
  protected copySource(c: DtoAdhkarChapter, x: DtoDhikr): string {
    const notes = x.body.footnotes.map((f, i) => `(${mushafNumber(i + 1)}) ${f.text}`);
    return [`«${c.source.title}» — ${c.source.author} · ${mushafNumber(x.number)} · ${mushafNumber(x.page)}`, ...notes].join('\n');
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
