import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { listOf } from '@component/books/book-items';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { ListSearchComponent } from '@shared/component/general/list-search/list-search';
import { DtoLifeSummary } from '@shared/schema/response/life';
import { LifeService } from '@shared/service/integration/life/life.service';
import { LifeProgressService } from '@shared/service/life-progress.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';
import { injectGroupNames } from './life-texts';
import { StageBarsComponent } from './stage-bars';

/** The Prophet's biography (F55): its stages in the order of Ibn Hisham, the events of each on a path with the date in the book's words, and all the chapters of the stage. */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-seerah-index',
  imports: [LoadErrorComponent, RouterLink, TranslatePipe, ListSearchComponent, StageBarsComponent],
  templateUrl: './seerah-index.html',
  styleUrl: './seerah-index.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeerahIndexComponent {
  /** The subjects on the Prophet ﷺ and his city, which open from here. */
  protected readonly subjects = ['prophet-day', 'shamail', 'madinah'] as const;

  /** The Lives. */
  private readonly service = inject(LifeService);

  /** The part. */
  protected readonly data = injectQuery(() => ({
    queryKey: ['lives', 'seerah'],
    queryFn: () => this.service.getPart('seerah'),
    staleTime: 60 * 60 * 1000,
  }));

  /** The events opened. */
  protected readonly opened = inject(LifeProgressService).opened;

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The groups' names. */
  protected readonly names = injectGroupNames();

  /** What is typed in the search box. */
  protected readonly query = signal('');

  /** The groups that are stages: those with chapters of Ibn Hisham of their own. */
  protected readonly stageGroups = computed(() => (this.data.data()?.part.groups ?? []).filter((g) => g.chapterFrom !== null));

  /** The name of the group of battles. */
  protected readonly battlesName = computed(() => {
    const group = this.data.data()?.part.groups.find((g) => g.code === 'battles');
    return group ? this.names.whole(group) : '';
  });

  /** The battles among the events, in their order. */
  protected readonly battles = computed(() => (this.data.data()?.part.lives ?? []).filter((l) => l.groups.includes('battles')));

  /** The stages with their events and their chapters; with a search, those whose title answers. */
  protected readonly stages = computed(() => {
    const d = this.data.data();
    const all = this.stageGroups().map((stage) => ({
      stage,
      events: d!.part.lives.filter((l) => l.groups.includes(stage.code)).map((event) => ({ event, date: this.date(event), books: event.books.map((b) => b.titleAr).join('، ') })),
      chapters: d!.chapters.filter((c) => c.number >= (stage.chapterFrom ?? 0) && c.number <= (stage.chapterTo ?? 0)).map((c) => ({ ...c, list: listOf(c.book) })),
    }));
    const q = this.query().trim();
    return q
      ? all
          .map((s) => ({ ...s, events: s.events.filter((e) => matchesSearch(e.event.nameAr, q)), chapters: s.chapters.filter((c) => matchesSearch(c.title, q)) }))
          .filter((s) => s.events.length || s.chapters.length)
      : all;
  });

  /** The first event not opened yet, or the first of all when every one was. */
  protected readonly next = computed(() => {
    const lives = this.data.data()?.part.lives ?? [];
    return lives.find((l) => !this.opened().has(l.code)) ?? lives[0];
  });

  /**
   * The date of an event in the words of its first book, unless its title already says it.
   *
   * @param event the event
   * @returns the words, or null
   */
  private date(event: DtoLifeSummary): string | null {
    const words = event.dates[0]?.words;
    return words && !event.nameAr.includes(words) ? words : null;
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
