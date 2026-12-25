import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { ButtonComponent } from '@shared/component/general/button/button';
import { TextToolbarComponent } from '@shared/component/business/text-toolbar/text-toolbar';
import { LocalDigitsPipe } from '@shared/pipes/local-digits.pipe';
import { DtoDictionaryLink } from '@shared/schema/response/dictionary';
import { DictionaryService } from '@shared/service/integration/dictionary/dictionary.service';
import { SettingsService } from '@shared/service/settings.service';
import { TextDisplayService } from '@shared/service/text-display.service';
import { localNumber, reportLink } from '@shared/utils/quran-text';
import { textBlockPieces } from '@shared/utils/text-blocks';

/** The books of the root shown at first; the others behind a button. */
const FIRST_TABS = 8;

/**
 * One entry of the dictionary (F52), whole, as the book has it: its root in the other books as tabs, the words it was
 * searched by tinted, its volume and page, and the entries before and after it.
 */
@Component({
  host: { class: 'design-page mx-auto max-w-5xl' },
  selector: 'tj-dictionary-entry',
  imports: [TranslatePipe, RouterLink, ButtonComponent, TextToolbarComponent, LocalDigitsPipe],
  templateUrl: './dictionary-entry.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DictionaryEntryComponent {
  /** The book's code, from the address. */
  readonly book = input.required<string>();

  /** The entry's number, from the address. */
  readonly number = input.required<string>();

  /** The search it was opened from (`?q=`). */
  readonly q = input<string>();

  /** The dictionary. */
  private readonly service = inject(DictionaryService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The texts, for the copied source. */
  private readonly translate = inject(TranslateService);

  /** The text's size. */
  protected readonly display = inject(TextDisplayService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The entry. */
  protected readonly entry = injectQuery(() => ({
    queryKey: ['dictionary-entry', this.book(), this.number(), this.q() ?? ''],
    queryFn: () => this.service.getEntry(this.book(), Number(this.number()), this.q() ?? ''),
    staleTime: 60 * 60 * 1000,
    retry: 1,
  }));

  /** The books, for the tabs' titles. */
  private readonly list = injectQuery(() => ({
    queryKey: ['dictionaries'],
    queryFn: () => this.service.getDictionaries(),
    staleTime: 60 * 60 * 1000,
  }));

  /** The text in paragraphs, each cut at the places of the search. */
  protected readonly paragraphs = computed(() => {
    const e = this.entry.data();
    return e ? textBlockPieces(e.text, e.marks) : [];
  });

  /** The books that have the root, each with its first entry of it. */
  protected readonly tabs = computed(() => {
    const first = new Map<string, DtoDictionaryLink>();
    for (const link of this.entry.data()?.sameRoot ?? []) {
      if (!first.has(link.dictionary)) {
        first.set(link.dictionary, link);
      }
    }
    return [...first.values()].map((link) => ({ ...link, title: this.titleOf(link.dictionary) }));
  });

  /** Whether every book that has the root is shown, and not the first ones only. */
  protected readonly everyTab = signal(false);

  /** The books shown above the entry: the first ones and the one that is open, or all. */
  protected readonly shownTabs = computed(() =>
    this.everyTab() ? this.tabs() : this.tabs().filter((t, i) => i < FIRST_TABS || t.dictionary === this.book()),
  );

  /** How many books have the root, written in the interface language. */
  protected readonly tabCount = computed(() => localNumber(this.tabs().length, this.lang()));

  /** The entries of the root in this book, when there are several. */
  protected readonly siblings = computed(() => {
    const here = (this.entry.data()?.sameRoot ?? []).filter((l) => l.dictionary === this.book());
    return here.length > 1 ? here : [];
  });

  /** The book, author, volume and page, under a copied text. */
  protected readonly source = computed(() => {
    const e = this.entry.data();
    return e ? `${e.dictionary.title} — ${e.dictionary.author} — ${this.place(e.volume, e.page)}` : '';
  });

  /** The link that reports a mistake in this entry. */
  protected readonly report = computed(() => reportLink(`Dictionary ${this.book()}-${this.number()}`));

  /**
   * A volume and a page in the interface language.
   *
   * @param v the volume
   * @param p the page, when the source gives it
   * @returns the words
   */
  protected place(v: number, p: number | null): string {
    const lang = this.lang();
    return p === null
      ? this.translate.instant('dictionary.volume', { v: localNumber(v, lang) })
      : this.translate.instant('dictionary.place', { v: localNumber(v, lang), p: localNumber(p, lang) });
  }

  /**
   * A book's title.
   *
   * @param code its code
   * @returns its title, or the code until the books are loaded
   */
  private titleOf(code: string): string {
    return this.list.data()?.dictionaries.find((d) => d.code === code)?.title ?? code;
  }
}
