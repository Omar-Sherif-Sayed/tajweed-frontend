import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { BookTextComponent } from '@shared/component/business/book-text/book-text';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { TextToolbarComponent } from '@shared/component/business/text-toolbar/text-toolbar';
import { ButtonComponent } from '@shared/component/general/button/button';
import { BookCode, DtoBookSearchHit } from '@shared/schema/response/book';
import { SettingsService } from '@shared/service/settings.service';
import { TextDisplayService, TextSection } from '@shared/service/text-display.service';
import { bookPlainText } from '@shared/utils/book-text';
import { localNumber, mushafNumber } from '@shared/utils/quran-text';
import { BookSearch } from './book-search';
import { BOOK_SECTIONS, HISN, listOf } from './book-items';

/**
 * The texts a search found in the books of a section, whole, each with its book, its chapter, its page and its tools:
 * copy, share, print. Nothing is shown before a search.
 */
@Component({
  host: { class: 'block' },
  selector: 'tj-book-found',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink, ButtonComponent, BookTextComponent, TextToolbarComponent],
  templateUrl: './book-found.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookFoundComponent {
  /** The search. */
  readonly search = input.required<BookSearch>();

  /** Whose tashkeel the visitor shows or hides here. */
  readonly section = input.required<TextSection>();

  /** Whether each text names its book: when several are searched. */
  readonly named = input(false);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** How the visitor reads the texts: the tashkeel and the size. */
  protected readonly display = inject(TextDisplayService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /**
   * The path of the section a text found is read in.
   *
   * @param h the text
   * @returns the path
   */
  protected path(h: DtoBookSearchHit): string {
    return h.book === HISN ? 'adhkar' : BOOK_SECTIONS[h.book as BookCode].path;
  }

  /**
   * What the link to a text found adds to its chapter's address: its book, or its number in «حصن المسلم».
   *
   * @param h the text
   * @returns the address's query
   */
  protected place(h: DtoBookSearchHit): Record<string, string | number | null> {
    return h.book === HISN ? { d: h.number } : { list: listOf(h.book) };
  }

  /**
   * A text found, as copied or shared.
   *
   * @param h the text
   * @returns plain text
   */
  protected copyText(h: DtoBookSearchHit): string {
    return bookPlainText(h.body);
  }

  /**
   * The source under a copied text: the book, its page, and its footnotes.
   *
   * @param h the text
   * @returns the source lines
   */
  protected copySource(h: DtoBookSearchHit): string {
    const book = this.search().first()?.counts.find((c) => c.book === h.book);
    const page = h.page === null ? '' : ` · ص ${mushafNumber(h.page)}`;
    return [`«${book?.title}» — ${book?.author}${page}`, ...h.body.footnotes.map((f, i) => `(${mushafNumber(i + 1)}) ${f.text}`)].join('\n');
  }

  /**
   * The book of a text found, with its author: two books can have one title.
   *
   * @param h the text
   * @returns the title and the author
   */
  protected bookTitle(h: DtoBookSearchHit): string {
    const book = this.search().first()?.counts.find((c) => c.book === h.book);
    return book ? `${book.title} — ${book.author}` : '';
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
