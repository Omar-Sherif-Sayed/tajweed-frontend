import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';
import { DuaBookCode } from '@shared/schema/response/dua';
import { DuaService } from '@shared/service/integration/dua/dua.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';
import { DUA_SECTIONS, shownNames } from './dua-items';

/** The chapter of the duas themselves in «الدعاء من الكتاب والسنة». */
const DUAS_CHAPTER = 6;

/** The study of «شرح أسماء الله الحسنى» that is only a heading: what it holds are the entries of the Names themselves. */
const NAMES_HEADING = 17;

/**
 * The duas (F23), the ruqyah (F38) and the Names of Allah (F39): a book by Sa'id ibn Ali ibn Wahf al-Qahtani, its chapters
 * in its own order. The duas open with their two parts — from the Quran, from the Sunnah (the author, 2026-11-20); the
 * Names with the 99 Names, each opening the chapter that explains it, then the rest of the book. Under the list: the
 * book, its edition and its notice.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-dua-book',
  imports: [TranslatePipe, RouterLink, TextFieldComponent],
  templateUrl: './dua-book.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DuaBookComponent {
  /** The book, from the route. */
  readonly book = input.required<DuaBookCode>();

  /** The books. */
  private readonly duas = inject(DuaService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The section: its path and its title. */
  protected readonly section = computed(() => DUA_SECTIONS[this.book()]);

  /** The chapter that holds the duas. */
  protected readonly duasChapter = DUAS_CHAPTER;

  /** What the visitor typed. */
  protected readonly query = signal('');

  /** The books with their chapters. */
  protected readonly books = injectQuery(() => ({
    queryKey: ['dua-books'],
    queryFn: () => this.duas.getBooks(),
    staleTime: 24 * 60 * 60 * 1000,
  }));

  /** This book. */
  protected readonly data = computed(() => this.books.data()?.books.find((b) => b.source.code === this.book()));

  /** The Names of Allah that match the search; none in the other books. */
  protected readonly names = computed(() => shownNames(this.data()?.names ?? [], this.query()));

  /** Its chapters: those that match the search or, beside the Names, the rest of the book. */
  protected readonly shown = computed(() => {
    const chapters = this.data()?.chapters ?? [];
    if (this.book() !== 'ASMA_SHARH') {
      return chapters.filter((c) => matchesSearch(c.title, this.query()));
    }
    const entries = new Set([NAMES_HEADING, ...(this.data()?.names ?? []).map((n) => n.chapter)]);
    return chapters.filter((c) => !entries.has(c.number));
  });

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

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
