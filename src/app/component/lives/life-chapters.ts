import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { listOf } from '@component/books/book-items';
import { DtoLifeChapter } from '@shared/schema/response/life';
import { DtoTopicScholarChapter } from '@shared/schema/response/topic';
import { SettingsService } from '@shared/service/settings.service';
import { localDuration } from '@shared/utils/digits';
import { minutes } from './life-texts';

/** The chapters of a life in the scholars' books, by their own titles and first words, each with the time it takes to read; one opens in its book. */
@Component({
  selector: 'tj-life-chapters',
  imports: [RouterLink],
  templateUrl: './life-chapters.html',
  styleUrl: './life-chapters.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LifeChaptersComponent {
  /** The chapters, book after book; those of a list have no first words. */
  readonly chapters = input.required<readonly (DtoTopicScholarChapter | DtoLifeChapter)[]>();

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The books with their chapters; a book this version does not know is left out. */
  protected readonly books = computed(() =>
    [...new Set(this.chapters().map((c) => c.book))].flatMap((book) => {
      const list = listOf(book);
      const chapters = this.chapters()
        .filter((c) => c.book === book)
        .map((c) => ({ ...c, opening: 'opening' in c ? c.opening : null, time: 'words' in c ? localDuration(minutes(c.words), 'minute', this.lang()) : null }));
      return list ? [{ list, title: chapters[0].bookTitle, author: chapters[0].author, chapters }] : [];
    }),
  );
}
