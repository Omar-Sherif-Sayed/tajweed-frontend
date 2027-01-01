import { ChangeDetectionStrategy, Component, computed, inject, effect, input, linkedSignal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { HadithChaptersComponent } from '@component/topics/hadith-chapters';
import { MushafBarsComponent } from '@component/topics/mushaf-bars';
import { TopicPassageComponent } from '@component/topics/topic-passage';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { ButtonComponent } from '@shared/component/general/button/button';
import { LifePartName } from '@shared/schema/response/life';
import { LifeService } from '@shared/service/integration/life/life.service';
import { LifeProgressService } from '@shared/service/life-progress.service';
import { describePage } from '@shared/service/page-head.service';
import { SettingsService } from '@shared/service/settings.service';
import { localDuration } from '@shared/utils/digits';
import { localNumber, reportLink } from '@shared/utils/quran-text';
import { LifeChaptersComponent } from './life-chapters';
import { LifePlacesComponent } from './life-places';
import { bookLink, honorific, injectGroupNames, minutes, timesNamed } from './life-texts';

/** How many ayahs of a prophet's name are shown before the visitor asks for more. */
const FIRST_AYAHS = 2;

/** The title of each part. */
const TITLES: Readonly<Record<LifePartName, string>> = { prophets: 'feature.f20', seerah: 'feature.f55', companions: 'feature.f21', scholars: 'feature.f51' };

/** What the chapters of the scholars' books are called in each part. */
const STORIES: Readonly<Record<LifePartName, string>> = { prophets: 'lives.story', seerah: 'lives.inSeerah', companions: 'topics.scholars', scholars: 'lives.inBiographies' };

/** A life: a prophet, an event of the Seerah, a Companion or a scholar. The ayahs first, then the chapters of hadith, the two Sahihs first, then the chapters of the scholars' books. Every word is the book's (tajweed-docs, AGENTS.md §6.10). */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-life-detail',
  imports: [LoadErrorComponent, RouterLink, TranslatePipe, ButtonComponent, HadithChaptersComponent, LifeChaptersComponent, LifePlacesComponent, MushafBarsComponent, TopicPassageComponent],
  templateUrl: './life-detail.html',
  styleUrl: './life-detail.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LifeDetailComponent {
  /** The part, from the route. */
  readonly part = input.required<LifePartName>();

  /** The life's code, from the route. */
  readonly code = input.required<string>();

  /** The Lives. */
  private readonly service = inject(LifeService);

  /** The events opened. */
  private readonly progress = inject(LifeProgressService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The groups' names. */
  protected readonly names = injectGroupNames();

  /** The life. */
  protected readonly data = injectQuery(() => ({
    queryKey: ['life', this.part(), this.code()],
    queryFn: () => this.service.getLife(this.part(), this.code()),
    staleTime: 60 * 60 * 1000,
  }));

  /** The title of the part. */
  protected readonly title = computed(() => TITLES[this.part()]);

  /** The words said after the name. */
  protected readonly honorific = computed(() => honorific(this.part(), this.data.data()?.life.nameAr ?? ''));

  /** How many times the prophet's name stands in the Quran. */
  protected readonly times = computed(() => (this.data.data() ? timesNamed(this.data.data()!.life) : 0));

  /** The time his story takes to read. */
  protected readonly time = computed(() => localDuration((this.data.data()?.chapters ?? []).reduce((n, c) => n + minutes(c.words), 0), 'minute', this.lang()));

  /** The author of the first book, whose ayahs are listed. */
  protected readonly author = computed(() => this.data.data()?.chapters[0]?.author ?? '');

  /** What the chapters of the scholars' books are called: his story, the books of Seerah, the books of biographies, or the scholars' books, as a Companion has chapters of history too. */
  protected readonly storyHeading = computed(() => STORIES[this.part()]);

  /** The dates, when the title does not already say all they say. */
  protected readonly dates = computed(() => {
    const life = this.data.data()?.life;
    return life?.dates.some((d) => !life.nameAr.includes(d.words)) ? life.dates : [];
  });

  /** The surah chosen in the drawing, or null; another life starts with none. */
  protected readonly surah = linkedSignal<string, number | null>({ source: () => this.code(), computation: () => null });

  /** Whether every ayah of the name is shown. */
  protected readonly every = linkedSignal<string, boolean>({ source: () => this.code(), computation: () => false });

  /** The ayahs of the name shown now: of the surah chosen, the first ones, or all. */
  protected readonly named = computed(() => {
    const all = this.data.data()?.named ?? [];
    const surah = this.surah();
    return surah ? all.filter((p) => p.surah === surah) : this.every() ? all : all.slice(0, FIRST_AYAHS);
  });

  /** The books of a scholar that this version can open. */
  protected readonly books = computed(() =>
    this.part() === 'scholars' ? (this.data.data()?.life.books ?? []).flatMap((book) => { const link = bookLink(book); return link ? [{ book, link }] : []; }) : [],
  );

  /** The events opened. */
  protected readonly opened = this.progress.opened;

  /** The link that reports a mistake here. */
  protected readonly report = computed(() => reportLink(`lives ${this.part()} ${this.code()}`));

  /** Remembers an event once its texts are here. */
  constructor() {
    describePage({ name: () => (this.data.data() ? `${this.data.data()!.life.nameAr} ${this.honorific()}` : null), error: () => this.data.error() });
    effect(() => {
      const d = this.data.data();
      if (d?.part === 'seerah') {
        untracked(() => this.progress.open(d.life.code));
      }
    });
  }

  /** Shows every ayah of the name. */
  protected all(): void {
    this.surah.set(null);
    this.every.set(true);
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
