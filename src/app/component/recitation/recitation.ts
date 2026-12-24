import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { SelectComponent, SelectOption } from '@shared/component/general/select/select';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { DtoRecitationSummary } from '@shared/schema/response/reciter';
import { PlayerService, RecitationMode } from '@shared/service/audio/player.service';
import { RecitationChoice } from '@shared/service/audio/recitation-choice';
import { QuranService } from '@shared/service/integration/quran/quran.service';
import { ReciterService } from '@shared/service/integration/reciter/reciter.service';
import { LocalDigitsPipe } from '@shared/pipes/local-digits.pipe';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber, surahName } from '@shared/utils/quran-text';
import { filterReciters } from '@shared/utils/reciter-search';
import { ButtonComponent } from '@shared/component/general/button/button';
import { ChoiceComponent } from '@shared/component/general/choice/choice';
import { ToggleGroupComponent, ToggleOption } from '@shared/component/general/toggle-group/toggle-group';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';

/** The languages that show the reciters' Arabic names (the others show their English names). */
const ARABIC_NAMES = ['ar', 'ur', 'fa', 'ps'];

/**
 * Recitation (F3, F4): the reciter picker — every reciter with his recitations, the riwayah always said, «listening
 * only» for a riwayah other than Hafs, an incomplete recitation's surah count (client guide §5 rules 1–2) — and the
 * modes: one surah, a range of ayahs (where ayah files or timings exist), or to the end of the Quran and again from
 * Al-Fatihah, forever; with repeat. Streaming only: no source allows downloading yet (F28).
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-recitation',
  imports: [LocalDigitsPipe, TranslatePipe, SelectComponent, ButtonComponent, ChoiceComponent, ToggleGroupComponent, TextFieldComponent],
  templateUrl: './recitation.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RecitationComponent {
  /** The catalogue. */
  private readonly reciters = inject(ReciterService);

  /** The surahs. */
  private readonly quran = inject(QuranService);

  /** The player. */
  private readonly player = inject(PlayerService);

  /** The chosen recitation. */
  protected readonly choice = inject(RecitationChoice);

  /** The interface language. */
  protected readonly settings = inject(SettingsService);

  /** The reciters. */
  protected readonly list = injectQuery(() => ({
    queryKey: ['reciters', this.settings.preferences().lang],
    queryFn: () => this.reciters.getReciters(),
    staleTime: 60 * 60 * 1000,
  }));

  /** The interface texts, for searching the styles by their names. */
  private readonly texts = inject(TranslateService);

  /** What the visitor typed in the reciters' search. */
  protected readonly query = signal('');

  /** The reciters that match the search — by the sheikh, the mushaf or the riwayah (the author, 2026-12-01). */
  protected readonly shown = computed(() =>
    filterReciters(this.list.data() ?? [], this.query(), (s) => String(this.texts.instant(`player.${s}`))),
  );

  /** The chosen recitation, with its surahs and sources. */
  protected readonly recitation = injectQuery(() => ({
    queryKey: ['recitation', this.choice.id()],
    queryFn: () => this.reciters.getRecitation(this.choice.id()),
    staleTime: 60 * 60 * 1000,
  }));

  /** The surahs, for names and ayah counts. */
  protected readonly surahs = injectQuery(() => ({
    queryKey: ['surahs', this.settings.preferences().lang],
    queryFn: () => this.quran.getSurahs(),
    staleTime: Infinity,
  }));

  /** The mode. */
  protected readonly mode = signal<RecitationMode>('surah');

  /** The modes offered: a range only where ayah files or timings exist. */
  protected readonly modeOptions = computed<ToggleOption[]>(() =>
    [
      { value: 'surah', label: '', key: 'player.modeSurah' },
      { value: 'range', label: '', key: 'player.modeRange' },
      { value: 'endless', label: '', key: 'player.modeEndless' },
    ].filter((o) => o.value !== 'range' || this.canRange()),
  );

  /** The surah. */
  protected readonly surah = signal(1);

  /** The first ayah (range and endless). */
  protected readonly from = signal(1);

  /** The last ayah (range). */
  protected readonly to = signal<number | null>(null);

  /** How many times. */
  protected readonly repeat = signal(1);

  /** Whether names are shown in Arabic. */
  protected readonly arabic = computed(() => ARABIC_NAMES.includes(this.settings.preferences().lang));

  /** Whether the chosen recitation can play part of a surah. */
  protected readonly canRange = computed(() => {
    const r = this.recitation.data();
    return !!r && (r.recitation.hasTimings || r.sources.some((s) => s.kind === 'AYAH_FILE'));
  });

  /** The chosen surah's ayah count. */
  protected readonly ayahCount = computed(() => this.surahs.data()?.find((s) => s.number === this.surah())?.ayahCount ?? 7);

  /** The ayah numbers of the chosen surah. */
  protected readonly ayahNumbers = computed(() => Array.from({ length: this.ayahCount() }, (_, i) => i + 1));

  /** The recitation's surahs for the list: «٢. البقرة». */
  protected readonly surahOptions = computed<SelectOption[]>(() =>
    (this.recitation.data()?.surahs ?? []).map((n) => ({ value: n, label: `${this.num(n)}. ${this.nameOf(n)}` })),
  );

  /** «From ayah» for the list. */
  protected readonly fromOptions = computed<SelectOption[]>(() =>
    this.ayahNumbers().map((n) => ({ value: n, label: this.num(n) })),
  );

  /** «To ayah» for the list: from the first ayah chosen. */
  protected readonly toOptions = computed<SelectOption[]>(() =>
    this.ayahNumbers().filter((n) => n >= this.from()).map((n) => ({ value: n, label: this.num(n) })),
  );

  /** How many times the surah or the range is heard. */
  protected readonly repeatOptions = computed<SelectOption[]>(() =>
    [1, 2, 3, 5, 7, 10].map((n) => ({ value: n, label: 'actions.repeat', params: { n: this.num(n) } })),
  );

  /**
   * The label of a recitation: its style when known, otherwise its own label (client guide §5 rule 2).
   *
   * @param r the recitation
   * @returns the text key or the label
   */
  protected styleOf(r: DtoRecitationSummary): string | null {
    return r.style ? `player.${r.style}` : null;
  }

  /**
   * A surah's name in the interface language.
   *
   * @param n the surah
   * @returns its name
   */
  protected nameOf(n: number): string {
    const s = this.surahs.data()?.find((x) => x.number === n);
    return s ? surahName(s, this.settings.preferences().lang) : String(n);
  }

  /**
   * A number in the interface language.
   *
   * @param n the number
   * @returns the number, formatted
   */
  protected num(n: number): string {
    return localNumber(n, this.settings.preferences().lang);
  }

  /**
   * Chooses a recitation; keeps the surah when it has it.
   *
   * @param id the recitation
   */
  protected choose(id: number): void {
    this.choice.choose(id);
  }

  /**
   * Chooses a surah.
   *
   * @param n the surah
   */
  protected chooseSurah(n: number): void {
    this.surah.set(n);
    this.from.set(1);
    this.to.set(null);
  }

  /** Plays with the chosen mode. */
  protected async play(): Promise<void> {
    const recitation = this.recitation.data();
    if (!recitation) {
      return;
    }
    const surah = recitation.surahs.includes(this.surah()) ? this.surah() : recitation.surahs[0];
    const mode = this.canRange() ? this.mode() : this.mode() === 'range' ? 'surah' : this.mode();
    await this.player.playRecitation({
      recitation,
      surah,
      mode,
      from: this.canRange() ? this.from() : 1,
      to: this.to() ?? this.ayahCount(),
      repeat: this.repeat(),
    });
  }
}
