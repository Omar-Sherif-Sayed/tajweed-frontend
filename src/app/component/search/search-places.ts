import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { CreateQueryResult, injectQuery } from '@tanstack/angular-query-experimental';
import { startWith } from 'rxjs';
import { topicKey } from '@component/topics/topic-texts';
import { AskedRequest, LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { SECTION_GROUPS, sectionLink } from '@shared/constants/sections';
import { LifePartName } from '@shared/schema/response/life';
import { DictionaryService } from '@shared/service/integration/dictionary/dictionary.service';
import { BookService } from '@shared/service/integration/book/book.service';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { LifeService } from '@shared/service/integration/life/life.service';
import { ReciterService } from '@shared/service/integration/reciter/reciter.service';
import { TopicService } from '@shared/service/integration/topic/topic.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';

/** How many names are shown. */
const NAMES = 24;

/** The section that shows each part of the Lives. */
const PARTS: Readonly<Record<LifePartName, string>> = { prophets: 'f20', seerah: 'f55', companions: 'f21', scholars: 'f51' };

/** The answer of a search, of which only the number is read. */
interface Totalled {
  /** How many texts answer. */
  readonly total: number;
}

/** A name that answers the search, with the page it opens. */
interface FoundName {
  /** The name. */
  readonly name: string;
  /** Whether it is written in Arabic in every language. */
  readonly arabic: boolean;
  /** The text key of the section it belongs to, or `null` for a section itself. */
  readonly place: string | null;
  /** Its page. */
  readonly link: readonly string[];
  /** What the page is asked, if anything. */
  readonly query: Readonly<Record<string, string>> | null;
}

/**
 * What a search of the application finds outside the Quran (the author, 2026-12-31: it was not clear what the search of the
 * header searches): the names of sections, subjects, prophets, events, Companions, scholars and reciters, each opening its
 * page; then how many texts of the hadiths, the books and the dictionary answer, each opening its own search with the same words.
 * A place that did not answer is named, with «try again»: without that it would look as if nothing was found there (RT-24).
 */
@Component({
  selector: 'tj-search-places',
  imports: [RouterLink, TranslatePipe, LoadErrorComponent],
  template: `
    @if (counts().length) {
      <ul class="mt-4 flex flex-wrap gap-2" data-places [attr.aria-label]="'nav.search' | translate">
        @for (c of counts(); track c.key) {
          <li>
            <a class="design-chip" [routerLink]="['/', lang()].concat(c.path)" [queryParams]="{ q: query() }">{{ c.key | translate }} · {{ num(c.total) }}</a>
          </li>
        }
      </ul>
    }
    <div data-unanswered>
      @if (unanswered(); as places) {
        <p class="mt-4 -mb-2 text-sm text-muted">{{ places }}</p>
      }
      <tj-load-error [requests]="asked" />
    </div>
    @if (names().length) {
      <h2 class="design-section">{{ 'search.names' | translate }}</h2>
      <ul class="design-grid" data-names>
        @for (n of names(); track $index) {
          <li>
            <a class="design-row" [routerLink]="n.link" [queryParams]="n.query">
              <span class="design-name min-w-0 flex-1" [attr.lang]="n.arabic ? 'ar' : null">{{ n.name }}</span>
              @if (n.place; as p) {
                <span class="design-meta">{{ p | translate }}</span>
              }
            </a>
          </li>
        }
      </ul>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchPlacesComponent {
  /** The words searched. */
  readonly query = input.required<string>();

  /** The hadiths. */
  private readonly hadith = inject(HadithService);

  /** The books. */
  private readonly bookService = inject(BookService);

  /** The dictionary. */
  private readonly dictionary = inject(DictionaryService);

  /** The Lives. */
  private readonly lives = inject(LifeService);

  /** The subjects. */
  private readonly topics = inject(TopicService);

  /** The reciters. */
  private readonly reciters = inject(ReciterService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface texts. */
  private readonly translate = inject(TranslateService);

  /** Fires when the texts of another language are shown. */
  private readonly shownLanguage = toSignal(this.translate.onLangChange.pipe(startWith(null)));

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Whether words are searched: a number alone is an ayah, a surah or a page. */
  private readonly words = computed(() => /\p{L}{2}/u.test(this.query()));

  /** How many hadiths of the books of hadith answer. */
  private readonly hadiths = this.total('hadith', () => this.hadith.searchCollections(this.query(), null, null, 0, 1));

  /** How many texts of the other books answer. */
  private readonly texts = this.total('books', () => this.bookService.search(null, this.query(), null, 0, 1));

  /** How many entries of the dictionary answer; it is asked for words in Arabic letters only, and refuses any other. */
  private readonly entries = this.total('dictionary', () => this.dictionary.search(this.query(), [], 0, 1), () => /(?=\p{L})\p{Script=Arabic}/u.test(this.query()));

  /** Every life. */
  private readonly everyLife = injectQuery(() => ({ queryKey: ['life-names'], queryFn: () => this.lives.getNames(), staleTime: 60 * 60 * 1000, enabled: this.words() }));

  /** Every subject. */
  private readonly everyTopic = injectQuery(() => ({ queryKey: ['topic-names'], queryFn: () => this.topics.getNames(), staleTime: 60 * 60 * 1000, enabled: this.words() }));

  /** Every reciter. */
  private readonly everyReciter = injectQuery(() => ({
    queryKey: ['reciter-names'],
    queryFn: () => this.reciters.getNames(),
    staleTime: 60 * 60 * 1000,
    enabled: this.words(),
  }));

  /** Everything that is asked here. */
  protected readonly asked: readonly AskedRequest[] = [this.hadiths, this.texts, this.entries, this.everyLife, this.everyTopic, this.everyReciter];

  /** The names of the places that did not answer, or an empty text. */
  protected readonly unanswered = computed(() => {
    this.shownLanguage();
    const places: readonly (readonly [string, readonly AskedRequest[]])[] = [
      ['nav.hadith', [this.hadiths]],
      ['feature.f14', [this.texts]],
      ['feature.f52', [this.entries]],
      ['search.names', [this.everyLife, this.everyTopic, this.everyReciter]],
    ];
    return places
      .filter(([, requests]) => requests.some((r) => r.isLoadingError()))
      .map(([key]) => this.text(key))
      .join(' · ');
  });

  /** The places whose texts answer, with their numbers. */
  protected readonly counts = computed(() =>
    [
      { key: 'nav.hadith', path: ['hadith'], total: this.hadiths.data() ?? 0 },
      { key: 'feature.f14', path: ['books'], total: this.texts.data() ?? 0 },
      { key: 'feature.f52', path: ['dictionary'], total: this.entries.data() ?? 0 },
    ].filter((c) => c.total > 0),
  );

  /** The names that answer: the sections, the subjects, the people, the reciters. */
  protected readonly names = computed<readonly FoundName[]>(() => {
    this.shownLanguage();
    if (!this.words()) {
      return [];
    }
    const at = ['/', this.lang()];
    const all: FoundName[] = [
      ...SECTION_GROUPS.flatMap((g) => g.sections)
        .filter((s) => s.state === 'ready' || s.state === 'inside')
        .map((s) => ({ name: this.text(`feature.${s.id}`), arabic: false, place: null, link: sectionLink(this.lang(), s) ?? at, query: null })),
      ...(this.everyTopic.data() ?? []).map((t) => ({ name: this.text(topicKey(t), t.nameAr), arabic: false, place: 'feature.f54', link: [...at, 'topics', t.code], query: null })),
      ...(this.everyLife.data() ?? []).flatMap((p) =>
        p.lives
          .filter((l) => p.part !== 'prophets' || l.code !== 'muhammad')
          .map((l) => ({ name: l.nameAr, arabic: true, place: `feature.${PARTS[p.part]}`, link: [...at, 'lives', p.part, l.code], query: null })),
      ),
      ...(this.everyReciter.data() ?? []).map((r) => {
        const name = this.lang() === 'ar' ? r.nameAr : r.nameEn;
        return { name, arabic: false, place: 'nav.recitation', link: [...at, 'recitation'], query: { q: name } };
      }),
    ];
    return all.filter((n) => matchesSearch(n.name, this.query())).slice(0, NAMES);
  });

  /**
   * A number in the interface language.
   *
   * @param n the number
   * @returns the number, formatted
   */
  protected num(n: number): string {
    return localNumber(n, this.lang());
  }

  /**
   * How many texts of a place answer the search.
   *
   * @param place the place's name, for the cache
   * @param ask what asks the backend for the first page, of one text: only the number is read
   * @param takes whether the place takes these words at all
   * @returns the number, once it is here
   */
  private total(place: string, ask: () => Promise<Totalled>, takes: () => boolean = () => true): CreateQueryResult<number> {
    return injectQuery(() => ({
      queryKey: ['search-total', place, this.query()],
      // A place that refuses these words as no words of its own has nothing to show; it did not fail.
      queryFn: () => ask().catch((e: unknown) => (e instanceof HttpErrorResponse && e.status === 400 ? Promise.resolve({ total: 0 }) : Promise.reject(e))),
      select: (first: Totalled) => first.total,
      staleTime: 60 * 60 * 1000,
      enabled: this.words() && takes(),
    }));
  }

  /**
   * A text of the interface.
   *
   * @param key its key
   * @param other what is shown when the interface has none
   * @returns the text
   */
  private text(key: string, other = ''): string {
    const found: string = this.translate.instant(key);
    return found === key ? other : found;
  }
}
