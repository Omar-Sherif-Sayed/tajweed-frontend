import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { DuaBookCode } from '@shared/schema/response/dua';
import { SettingsService } from '@shared/service/settings.service';
import { BookMap, mapOf } from './book-figures';

/** A chapter of a book, as its place and its title. */
export interface MappedChapter {
  /** Its place in the book. */
  readonly number: number;
  /** Its title in the book. */
  readonly title: string;
}

/** A chapter with its map. */
interface ChapterMap {
  /** The chapter's place in the book. */
  readonly chapter: number;
  /** The chapter's title in the book. */
  readonly title: string;
  /** Its map. */
  readonly map: BookMap;
}

/**
 * The maps of some chapters of a book, side by side, each opening its chapter: all of them on the book's page (F14), and those of the
 * parts named in a station of a subject (F54). A chapter without a map is left out, and nothing is shown when none has one. The maps of
 * «نزهة المشتاق» have the south at their top, and the line under them says so.
 */
@Component({
  selector: 'tj-book-maps',
  imports: [RouterLink, TranslatePipe],
  templateUrl: './book-maps.html',
  host: { class: 'block' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookMapsComponent {
  /** The book's code. */
  readonly book = input.required<DuaBookCode>();

  /** The book's name in the address of its chapters (`?list=`). */
  readonly list = input.required<string>();

  /** The chapters. */
  readonly chapters = input.required<readonly MappedChapter[]>();

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The chapters that have a map, in the order given. */
  protected readonly maps = computed<readonly ChapterMap[]>(() =>
    this.chapters().flatMap(({ number, title }) => {
      const map = mapOf(this.book(), number);
      return map ? [{ chapter: number, title, map }] : [];
    }),
  );

  /** The manuscripts they are from, each once. */
  protected readonly manuscripts = computed(() => [...new Set(this.maps().map((m) => m.map.manuscript))]);
}
