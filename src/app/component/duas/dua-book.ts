import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { ButtonComponent } from '@shared/component/general/button/button';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';
import { DuaBookCode } from '@shared/schema/response/dua';
import { DuaService } from '@shared/service/integration/dua/dua.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';
import { DUA_SECTIONS, shownNames } from './dua-items';
import { NameListsComponent } from './name-lists';

/** The chapter of the duas themselves in «الدعاء من الكتاب والسنة». */
const DUAS_CHAPTER = 6;

/** The study of «شرح أسماء الله الحسنى» that is only a heading: what it holds are the entries of the Names themselves. */
const NAMES_HEADING = 17;

/** A book of the Names to choose. */
interface ListOption {
  /** Its code in the address: a collection of hadith, `all`, or empty for al-Qahtani's book. */
  readonly code: string;
  /** Its title, in Arabic. */
  readonly title: string;
  /** The text key shown instead of a title, or empty. */
  readonly key: string;
  /** The title's language, or `null` for a text of the interface. */
  readonly lang: 'ar' | null;
}

/** The hadiths that list the Names, by their collection. */
const HADITH_LISTS: readonly ListOption[] = [
  { code: 'tirmidhi', title: 'جامع الترمذي', key: '', lang: 'ar' },
  { code: 'ibnmajah', title: 'سنن ابن ماجه', key: '', lang: 'ar' },
];

/**
 * The duas (F23), the ruqyah (F38) and the Names of Allah (F39): a book by Sa'id ibn Ali ibn Wahf al-Qahtani, its chapters
 * in its own order. The duas open with their two parts — from the Quran, from the Sunnah (the author, 2026-11-20); the
 * Names with the 99 Names, each opening the chapter that explains it, then the rest of the book. Under the list: the
 * book, its edition and its notice. The Names are also listed as two hadiths have them, one book or all together
 * (`?list=`; the author, 2026-12-26: never one source).
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-dua-book',
  imports: [TranslatePipe, RouterLink, ButtonComponent, TextFieldComponent, NameListsComponent],
  templateUrl: './dua-book.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DuaBookComponent {
  /** The book, from the route. */
  readonly book = input.required<DuaBookCode>();

  /** The list of the Names chosen (`?list=`): a collection of hadith, `all`, or al-Qahtani's book without it. */
  readonly list = input<string>();

  /** Puts the choice in the address. */
  private readonly router = inject(Router);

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

  /** The list of the Names shown: empty for al-Qahtani's book. */
  protected readonly shownList = computed(() => {
    const chosen = this.list() ?? '';
    return this.book() === 'ASMA_SHARH' && (chosen === 'all' || HADITH_LISTS.some((l) => l.code === chosen)) ? chosen : '';
  });

  /** Whether al-Qahtani's book itself is shown, whole. */
  protected readonly own = computed(() => !this.shownList());

  /** The books of the Names to choose from. */
  protected readonly listOptions = computed<readonly ListOption[]>(() => [
    { code: '', title: this.data()?.source.title ?? '', key: '', lang: 'ar' },
    ...HADITH_LISTS,
    { code: 'all', title: '', key: 'dictionary.allBooks', lang: null },
  ]);

  /**
   * Chooses the book whose Names are shown; the search stays.
   *
   * @param code its code
   */
  protected chooseList(code: string): void {
    void this.router.navigate([], { queryParams: { list: code || null } });
  }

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
