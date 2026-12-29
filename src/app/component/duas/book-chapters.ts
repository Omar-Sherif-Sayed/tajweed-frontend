import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { DtoDuaBook } from '@shared/schema/response/dua';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { chapterParts } from './dua-items';

/**
 * The chapters of a book that stands beside a section's first one, under the book's own parts, each with its page: those
 * that answer what is typed. A part opens when it is pressed, and by itself during a search.
 */
@Component({
  host: { class: 'mt-4 block space-y-3', '[attr.data-book]': 'list() ?? book().source.code' },
  selector: 'tj-book-chapters',
  imports: [NgTemplateOutlet, TranslatePipe, RouterLink],
  templateUrl: './book-chapters.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookChaptersComponent {
  /** The book. */
  readonly book = input.required<DtoDuaBook>();

  /** Its name in the address (`?list=`), or `null` for a section's first book. */
  readonly list = input.required<string | null>();

  /** The section's path. */
  readonly path = input.required<string>();

  /** What the visitor typed. */
  readonly query = input('');

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The parts with the chapters shown. */
  protected readonly parts = computed(() => chapterParts(this.book().chapters, this.query().trim()));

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
