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

/** The chapter of the duas themselves in «الدعاء من الكتاب والسنة». */
const DUAS_CHAPTER = 6;

/**
 * The duas (F23) and the ruqyah (F38): a book by Sa'id ibn Ali ibn Wahf al-Qahtani, its chapters in its own order. The
 * duas open with their two parts — from the Quran, from the Sunnah (the author, 2026-11-20). Under the list: the book,
 * its edition and its notice.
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

  /** Whether this is the ruqyah. */
  protected readonly ruqyah = computed(() => this.book() === 'RUQYAH_KITAB_SUNNAH');

  /** The section's path. */
  protected readonly path = computed(() => (this.ruqyah() ? 'ruqyah' : 'duas'));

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

  /** Its chapters that match the search. */
  protected readonly shown = computed(() => (this.data()?.chapters ?? []).filter((c) => matchesSearch(c.title, this.query())));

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
