import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { TextToolbarComponent } from '@shared/component/business/text-toolbar/text-toolbar';
import { SelectComponent, SelectOption } from '@shared/component/general/select/select';
import { TashkeelHtmlPipe } from '@shared/pipes/tashkeel.pipe';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { DtoAyah, DtoSurah } from '@shared/schema/response/quran';
import { PlayerService } from '@shared/service/audio/player.service';
import { RecitationChoice } from '@shared/service/audio/recitation-choice';
import { DictionaryService } from '@shared/service/integration/dictionary/dictionary.service';
import { ReciterService } from '@shared/service/integration/reciter/reciter.service';
import { StudyContentService } from '@shared/service/integration/study/study-content.service';
import { TafsirService } from '@shared/service/integration/tafsir/tafsir.service';
import { MARKER_COLOURS, ReadingService } from '@shared/service/reading.service';
import { SettingsService } from '@shared/service/settings.service';
import { StudyService } from '@shared/service/study.service';
import { TextDisplayService } from '@shared/service/text-display.service';
import { ayahWords } from '@shared/utils/ayah-words';
import { localNumber, reportLink, surahName } from '@shared/utils/quran-text';
import { ayahRecitations } from '@shared/utils/reciter-list';
import { ButtonComponent } from '@shared/component/general/button/button';
import { ChoiceComponent } from '@shared/component/general/choice/choice';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';

/**
 * The actions on an ayah or a range (F26) and its markers (F25), in a sheet over the reader: a marker colour (a tint
 * over the ayah and its number — the author, 2026-11-20), copy the ayah with its reference, listen to it or to a range
 * («from … to», with repeat) in the recitation chosen here or on the recitation page (one choice), and read all its tafsirs (F5) as the backend has synced them,
 * with the Quran Foundation's credit; a private note on the ayah (F32); share it as text (F33 — the text exactly as
 * received with its reference; as an image it waits for the font's permission). The virtue (F29) waits for its
 * hadith edition. Each tafsir has the text tools (size, copy, share, print); its tashkeel switch waits for the
 * ayahs it quotes to be marked (al-Tabari writes some with no mark around them). «Word meanings» shows the ayah with
 * each word that has a root as a link to the dictionary (F52): the root is the Quranic Arabic Corpus's, a way into the
 * dictionary and not a statement about the ayah. Under them, the meanings of its difficult words (F34) from two books that name
 * the ayah themselves, each as its book writes it, with its name and source: both open, and a book's name folds it.
 */
@Component({
  selector: 'tj-ayah-actions',
  imports: [TranslatePipe, RouterLink, SelectComponent, TextToolbarComponent, TashkeelHtmlPipe, ButtonComponent, ChoiceComponent, TextFieldComponent],
  templateUrl: './ayah-actions.html',
  host: { '(document:keydown.escape)': 'closed.emit()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AyahActionsComponent {
  /** The surah. */
  readonly surah = input.required<DtoSurah>();

  /** The ayah. */
  readonly ayah = input.required<DtoAyah>();

  /** Whether the sheet opens on the tafsirs, for a link that promises them. */
  readonly openTafsirs = input(false);

  /** Emitted when the sheet is closed. */
  readonly closed = output<void>();

  /** The markers. */
  protected readonly reading = inject(ReadingService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The player. */
  private readonly player = inject(PlayerService);

  /** The chosen recitation: the one of the recitation page. */
  protected readonly choice = inject(RecitationChoice);

  /** The recitations. */
  private readonly reciters = inject(ReciterService);

  /** The interface texts, for the names of the styles. */
  private readonly texts = inject(TranslateService);

  /** The tafsirs. */
  private readonly tafsirService = inject(TafsirService);

  /** The dictionary, for the words' roots. */
  private readonly dictionary = inject(DictionaryService);

  /** The meanings of the words. */
  private readonly studyContent = inject(StudyContentService);

  /** The marker colours. */
  protected readonly colours = MARKER_COLOURS;

  /** The last ayah of the range to listen to. */
  protected readonly to = signal<number | null>(null);

  /** How many times the range is played. */
  protected readonly repeat = signal(1);

  /** Whether the tafsirs are shown. */
  protected readonly showTafsirs = linkedSignal(() => this.openTafsirs());

  /** Whether the words are shown with their way to the dictionary. */
  protected readonly showWords = signal(false);

  /** The books of meanings the visitor closed or opened again; before that, all are open. Forgotten with the ayah. */
  private readonly foldedBook = linkedSignal<Record<string, boolean>>(() => (this.ayah(), {}));

  /** Whether the ayah was just copied. */
  protected readonly copied = signal(false);

  /** The chosen recitation (to know whether a range can be played). */
  protected readonly recitation = injectQuery(() => ({
    queryKey: ['recitation', this.choice.id()],
    queryFn: () => this.reciters.getRecitation(this.choice.id()),
    staleTime: 60 * 60 * 1000,
  }));

  /** The reciters. */
  private readonly catalogue = injectQuery(() => ({
    queryKey: ['reciters', this.settings.preferences().lang],
    queryFn: () => this.reciters.getReciters(),
    staleTime: 60 * 60 * 1000,
  }));

  /** The recitations that can be heard from this ayah (the author, 2026-12-28), and the chosen one whatever it is. */
  protected readonly reciterOptions = computed<SelectOption[]>(() =>
    ayahRecitations(this.catalogue.data() ?? [], this.lang(), (s) => String(this.texts.instant(`player.${s}`)), this.choice.id()),
  );

  /** Every tafsir of the ayah, loaded when asked for. */
  protected readonly tafsirs = injectQuery(() => ({
    queryKey: ['tafsirs', this.ayah().surahNumber, this.ayah().number],
    queryFn: () => this.tafsirService.getAyahTafsirs(this.ayah().surahNumber, this.ayah().number),
    enabled: this.showTafsirs(),
  }));

  /** The words that lead to the dictionary, loaded when asked for. */
  protected readonly roots = injectQuery(() => ({
    queryKey: ['ayah-roots', this.ayah().surahNumber, this.ayah().number],
    queryFn: () => this.dictionary.getAyahRoots(this.ayah().surahNumber, this.ayah().number),
    enabled: this.showWords(),
  }));

  /** The meanings of its difficult words, loaded with them. */
  protected readonly meanings = injectQuery(() => ({
    queryKey: ['ayah-meanings', this.ayah().surahNumber, this.ayah().number],
    queryFn: () => this.studyContent.getAyahMeanings(this.ayah().surahNumber, this.ayah().number),
    enabled: this.showWords(),
  }));

  /** The books of meanings, each with whether it is open. */
  protected readonly meaningBooks = computed(() =>
    (this.meanings.data()?.books ?? []).map((book) => ({ book, open: this.foldedBook()[book.code] ?? true })),
  );

  /** The ayah's words, each with the entry it opens. */
  protected readonly words = computed(() => ayahWords(this.ayah(), this.roots.data()?.words ?? []));

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The range's last ayah, defaulting to the ayah itself. */
  protected readonly last = computed(() => Math.max(this.ayah().number, Math.min(this.surah().ayahCount, this.to() ?? this.ayah().number)));

  /** Whether the chosen recitation can play part of a surah (ayah files, or a surah file with timings). */
  protected readonly canRange = computed(() => {
    const r = this.recitation.data();
    return !r || r.recitation.hasTimings || r.sources.some((s) => s.kind === 'AYAH_FILE');
  });

  /** The ayah's reference, e.g. «البقرة 255», in the interface language's digits. */
  protected readonly reference = computed(() => `${surahName(this.surah(), this.settings.preferences().lang)} ${this.num(this.ayah().number)}`);

  /** The ayah numbers after this one, for «to ayah». */
  protected readonly following = computed(() =>
    Array.from({ length: this.surah().ayahCount - this.ayah().number + 1 }, (_, i) => this.ayah().number + i),
  );

  /** «To ayah» for the list. */
  protected readonly followingOptions = computed<SelectOption[]>(() =>
    this.following().map((n) => ({ value: n, label: this.num(n) })),
  );

  /** How many times the range is heard. */
  protected readonly repeatOptions = computed<SelectOption[]>(() =>
    [1, 2, 3, 5, 7, 10].map((n) => ({ value: n, label: 'actions.repeat', params: { n: this.num(n) } })),
  );

  /** The visitor's notes. */
  protected readonly study = inject(StudyService);

  /** Whether the note is being written. */
  protected readonly writing = signal(false);

  /** Whether the ayah was shared or copied for sharing. */
  protected readonly shared = signal(false);

  /** The ayah's note, or an empty text. */
  protected readonly note = computed(() => this.study.notes()[`${this.ayah().surahNumber}:${this.ayah().number}`] ?? '');

  /** The note as it is being written, or none before a key is pressed; forgotten when another ayah is opened. */
  protected readonly draft = linkedSignal<string | null>(() => (this.ayah(), null));

  /** The link that reports a mistake in this ayah. */
  protected readonly report = computed(() => reportLink(`Quran ${this.ayah().surahNumber}:${this.ayah().number}`));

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
   * Puts a marker of a colour on the ayah, or removes it.
   *
   * @param id the colour, or `null`
   */
  protected mark(id: string | null): void {
    this.reading.setMarker(this.ayah().surahNumber, this.ayah().number, id);
  }

  /**
   * Saves the ayah's note (an empty text removes it).
   *
   * @param text the note
   */
  protected saveNote(text: string): void {
    this.study.saveNote(this.ayah().surahNumber, this.ayah().number, text);
    this.draft.set(null);
    this.writing.set(false);
  }

  /** Shares the ayah as text — exactly as received, with its reference — or copies it where sharing is not offered. */
  protected async share(): Promise<void> {
    const a = this.ayah();
    const text = `${a.text} [${this.surah().nameAr} ${a.surahNumber}:${a.number}]`;
    try {
      if (navigator.share) {
        await navigator.share({ text });
      } else {
        await navigator.clipboard?.writeText(text);
      }
      this.shared.set(true);
    } catch {
      // the visitor closed the share sheet
    }
  }

  /**
   * Opens or closes a book of meanings.
   *
   * @param code the book
   * @param open whether it becomes open
   */
  protected foldBook(code: string, open: boolean): void {
    this.foldedBook.update((f) => ({ ...f, [code]: open }));
  }

  /** Copies the ayah — its text exactly as received — with its reference. */
  protected async copy(): Promise<void> {
    const a = this.ayah();
    await navigator.clipboard?.writeText(`${a.text} [${this.surah().nameAr} ${a.surahNumber}:${a.number}]`);
    this.copied.set(true);
  }

  /** Plays the ayah or the range in the chosen recitation, with repeat. */
  protected async listen(): Promise<void> {
    const recitation = this.recitation.data() ?? (await this.reciters.getRecitation(this.choice.id()));
    const a = this.ayah();
    if (this.canRange()) {
      await this.player.playRecitation({
        recitation,
        surah: a.surahNumber,
        mode: 'range',
        from: a.number,
        to: this.last(),
        repeat: this.repeat(),
      });
    } else {
      await this.player.playRecitation({ recitation, surah: a.surahNumber, mode: 'surah', repeat: this.repeat() });
    }
    this.closed.emit();
  }

  /** How the visitor reads the texts: the tashkeel and the size. */
  protected readonly display = inject(TextDisplayService);

  /** Whether the tafsirs show their tashkeel. */
  protected readonly tafsirMarks = computed(() => this.display.shown('tafsir'));
}
