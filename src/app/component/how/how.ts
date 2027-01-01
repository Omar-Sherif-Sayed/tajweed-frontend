import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { startWith } from 'rxjs';
import { IconComponent } from '@shared/component/general/icon/icon';
import { LANGUAGES } from '@shared/constants/languages';
import { DictionaryService } from '@shared/service/integration/dictionary/dictionary.service';
import { HadithService } from '@shared/service/integration/hadith/hadith.service';
import { RadioService } from '@shared/service/integration/radio/radio.service';
import { ReciterService } from '@shared/service/integration/reciter/reciter.service';
import { TafsirService } from '@shared/service/integration/tafsir/tafsir.service';
import { SettingsService } from '@shared/service/settings.service';
import { intlLocale } from '@shared/utils/digits';
import { BarRow, HowBarsComponent } from './how-bars';
import { FlowStage, HowFlowComponent } from './how-flow';

/** A number of the content and what it counts. */
interface Count {
  /** The key of its label. */
  readonly label: string;
  /** The number as the interface writes it. */
  readonly shown: string;
}

/**
 * «كيف يعمل التطبيق»: the way of the content from its source to the screen, what stays on the device, how a recitation
 * plays and how prayer times are calculated, in drawings; then the content in numbers. **Every number is counted from the
 * backend's own lists** when the page opens, never written here, so it cannot grow old; what cannot be read is left out.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-how',
  imports: [LoadErrorComponent, TranslatePipe, RouterLink, IconComponent, HowFlowComponent, HowBarsComponent],
  templateUrl: './how.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HowComponent {
  /** The reciters and the radio stations. */
  private readonly reciterService = inject(ReciterService);

  /** The radio stations' catalogue. */
  private readonly radioService = inject(RadioService);

  /** The tafsirs. */
  private readonly tafsirService = inject(TafsirService);

  /** The hadith books. */
  private readonly hadithService = inject(HadithService);

  /** The dictionary's books. */
  private readonly dictionaryService = inject(DictionaryService);

  /** The interface texts. */
  private readonly translate = inject(TranslateService);

  /** Fires when the texts of another language are shown. */
  private readonly shownLanguage = toSignal(this.translate.onLangChange.pipe(startWith(null)));

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  private readonly lang = computed(() => this.settings.preferences().lang);

  /** From the source to the screen. */
  protected readonly path: readonly FlowStage[] = [
    { icon: 'volumes', title: 'how.path1t', text: 'how.path1' },
    { icon: 'search', title: 'how.path2t', text: 'how.path2' },
    { icon: 'sheet', title: 'how.path3t', text: 'how.path3' },
    { icon: 'book', title: 'how.path4t', text: 'how.path4' },
  ];

  /** What stays on the device, and what is asked of the server. */
  protected readonly privacy: readonly Required<FlowStage>[] = [
    { icon: 'home', title: 'how.private1t', text: 'how.private1' },
    { icon: 'globe', title: 'how.private2t', text: 'how.private2' },
  ];

  /** How a recitation plays. */
  protected readonly sound: readonly FlowStage[] = [
    { icon: 'hand', text: 'how.sound1' },
    { icon: 'sheet', text: 'how.sound2' },
    { icon: 'ear', text: 'how.sound3' },
    { icon: 'progress', text: 'how.sound4' },
  ];

  /** How prayer times are calculated. */
  protected readonly times: readonly FlowStage[] = [
    { icon: 'pin', text: 'how.times1' },
    { icon: 'ex-cal', text: 'how.times2' },
    { icon: 'sun', text: 'how.times3' },
  ];

  /** The reciters. */
  private readonly reciters = injectQuery(() => ({
    queryKey: ['reciters', this.lang()],
    queryFn: () => this.reciterService.getReciters(),
  }));

  /** The radio stations. */
  private readonly radios = injectQuery(() => ({
    queryKey: ['radios', this.lang()],
    queryFn: () => this.radioService.getRadios(),
  }));

  /** The tafsirs. */
  private readonly tafsirs = injectQuery(() => ({
    queryKey: ['tafsirs'],
    queryFn: () => this.tafsirService.getTafsirs(),
  }));

  /** The hadith books. */
  private readonly collections = injectQuery(() => ({
    queryKey: ['hadith-collections'],
    queryFn: () => this.hadithService.getCollections(),
  }));

  /** The dictionary's books. */
  private readonly dictionaries = injectQuery(() => ({
    queryKey: ['dictionaries'],
    queryFn: () => this.dictionaryService.getDictionaries(),
  }));

  /** The requests the numbers are counted from, to say when one did not come and to ask for it again. */
  protected readonly numbers = [this.reciters, this.radios, this.tafsirs, this.collections, this.dictionaries];

  /** The numbers that are here; a list that is empty or not read yet has none. */
  protected readonly counts = computed<Count[]>(() => {
    const reciters = this.reciters.data();
    const books = this.dictionaries.data()?.dictionaries;
    const all: [label: string, n: number | undefined][] = [
      ['how.reciters', reciters?.length],
      ['how.recitations', reciters?.reduce((n, r) => n + r.recitations.length, 0)],
      ['how.radios', this.radios.data()?.stations.length],
      ['how.tafsirs', this.tafsirs.data()?.tafsirs.length],
      ['how.collections', this.collections.data()?.collections.length],
      ['how.books', books?.length],
      ['how.entries', books?.reduce((n, b) => n + b.entryCount, 0)],
      ['how.languages', LANGUAGES.length],
    ];
    return all.flatMap(([label, n]) => (n ? [{ label, shown: this.count(n) }] : []));
  });

  /** The hadiths of each book, in the order the hadith page lists them. */
  protected readonly hadithRows = computed<BarRow[] | null>(() => {
    const arabic = this.lang() === 'ar';
    const rows = this.collections.data()?.collections.map((c) => {
      const name = (arabic ? (c.titleAr ?? c.titleEn) : (c.titleEn ?? c.titleAr)) ?? c.name;
      return { name, lang: name === c.titleAr ? 'ar' : 'en', value: c.hadithCount, shown: this.count(c.hadithCount) };
    });
    return rows?.length ? rows : null;
  });

  /** The dictionary's entries by kind of book, the most first. */
  protected readonly entryRows = computed<BarRow[] | null>(() => {
    this.shownLanguage();
    const sums = new Map<string, number>();
    for (const b of this.dictionaries.data()?.dictionaries ?? []) {
      sums.set(b.category, (sums.get(b.category) ?? 0) + b.entryCount);
    }
    const rows = [...sums]
      .sort((a, b) => b[1] - a[1])
      .map(([kind, value]) => ({ name: this.translate.instant(`dictionary.group.${kind.toLowerCase()}`), value, shown: this.count(value) }));
    return rows.length ? rows : null;
  });

  /**
   * A count as the interface writes it.
   *
   * @param n the count
   * @returns its digits, with the language's separator between the thousands
   */
  private count(n: number): string {
    return new Intl.NumberFormat(intlLocale(this.lang())).format(n);
  }
}
