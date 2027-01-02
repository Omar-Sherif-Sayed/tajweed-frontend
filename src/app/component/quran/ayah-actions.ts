import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, linkedSignal, output, signal, untracked, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import { listOf } from '@component/books/book-items';
import { BookTextComponent } from '@shared/component/business/book-text/book-text';
import { TextToolbarComponent } from '@shared/component/business/text-toolbar/text-toolbar';
import { SelectComponent, SelectOption } from '@shared/component/general/select/select';
import { SheetComponent } from '@shared/component/general/sheet/sheet';
import { TashkeelHtmlPipe } from '@shared/pipes/tashkeel.pipe';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { DtoAyah, DtoSurah } from '@shared/schema/response/quran';
import { PlayerService } from '@shared/service/audio/player.service';
import { RecitationChoice } from '@shared/service/audio/recitation-choice';
import { CauseService } from '@shared/service/integration/cause/cause.service';
import { DictionaryService } from '@shared/service/integration/dictionary/dictionary.service';
import { ReciterService } from '@shared/service/integration/reciter/reciter.service';
import { MeaningService } from '@shared/service/integration/meaning/meaning.service';
import { tafsirAuthor } from '@shared/constants/tafsir-authors';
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

/** How far the recitation goes from the ayah: the ayah alone, a range, the end of its surah, or the end of the mushaf and round again. */
type Extent = 'ayah' | 'range' | 'surahEnd' | 'endless';

/** One choice of how far to listen. */
interface ExtentOption {
  /** How far. */
  readonly value: Extent;
  /** The key of its text. */
  readonly key: string;
}

/**
 * The actions on an ayah or a range (F26) and its markers (F25), in a sheet over the reader: a marker colour (a tint
 * over the ayah and its number — the author, 2026-11-20), copy the ayah with its reference, listen to it alone, to a range
 * («from … to»), to the end of its surah or on to the end of the mushaf (the author, 2026-12-28) in the recitation chosen here
 * or on the recitation page (one choice), and read all its tafsirs (F5) as the backend has synced them,
 * with the Quran Foundation's credit; a private note on the ayah (F32); share it as text (F33 — the text exactly as
 * received with its reference; as an image it waits for the font's permission). The virtue (F29) waits for its
 * hadith edition. Each tafsir has the text tools (size, copy, share, print); its tashkeel switch waits for the
 * ayahs it quotes to be marked (al-Tabari writes some with no mark around them). «Word meanings» shows the ayah with
 * each word that has a root as a link to the dictionary (F52): the root is the Quranic Arabic Corpus's, a way into the
 * dictionary and not a statement about the ayah. Under them, the meanings of its difficult words (F34) from two books that name
 * the ayah themselves, each as its book writes it, with its name and source: both open, and a book's name folds it. «Causes of
 * revelation» shows why it was revealed (F34) as the scholars' books report it, each text whole, with the way to its chapter.
 */
@Component({
  selector: 'tj-ayah-actions',
  imports: [BookTextComponent, LoadErrorComponent, TranslatePipe, RouterLink, SelectComponent, SheetComponent, TextToolbarComponent, TashkeelHtmlPipe, ButtonComponent, ChoiceComponent, TextFieldComponent],
  templateUrl: './ayah-actions.html',
  host: { class: '[overflow-wrap:anywhere]' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AyahActionsComponent {
  /** The surah. */
  readonly surah = input.required<DtoSurah>();

  /** The ayah. */
  readonly ayah = input.required<DtoAyah>();

  /** Whether the sheet opens on the tafsirs, for a link that promises them: a tafsir's id opens at that one, 0 on none. */
  readonly openTafsirs = input(0);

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
  private readonly meaningService = inject(MeaningService);

  /** The causes of revelation. */
  private readonly causeService = inject(CauseService);

  /** The marker colours. */
  protected readonly colours = MARKER_COLOURS;

  /** The choices of how far to listen, in the order shown. */
  protected readonly extents: readonly ExtentOption[] = [
    { value: 'ayah', key: 'actions.only' },
    { value: 'range', key: 'player.modeRange' },
    { value: 'surahEnd', key: 'actions.toSurahEnd' },
    { value: 'endless', key: 'player.modeEndless' },
  ];

  /** How far to listen: the ayah alone until another is chosen. */
  protected readonly extent = signal<Extent>('ayah');

  /** The first ayah chosen for a range; forgotten when another ayah is opened. */
  protected readonly from = linkedSignal<number | null>(() => (this.ayah(), null));

  /** The last ayah chosen for a range; forgotten when another ayah is opened. */
  protected readonly to = linkedSignal<number | null>(() => (this.ayah(), null));

  /** How many times the range is played. */
  protected readonly repeat = signal(1);

  /** Whether the tafsirs are shown. */
  protected readonly showTafsirs = linkedSignal(() => this.openTafsirs() > 0);

  /** Whether the words are shown with their way to the dictionary. */
  protected readonly showWords = signal(false);

  /** Whether the causes of its revelation are shown. */
  protected readonly showCauses = signal(false);

  /** The books of meanings and of causes the visitor closed or opened again; before that, all are open. Forgotten with the ayah. */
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

  /** The window it stands in, closed when the recitation starts. */
  private readonly sheet = viewChild.required(SheetComponent);

  /** The heading of the tafsirs, once they are shown. */
  private readonly tafsirsTitle = viewChild<ElementRef<HTMLElement>>('tafsirsTitle');

  /** They stand under everything else in the sheet: when they arrive, the sheet moves to them, or to the one asked for. */
  private readonly toTafsirs = afterRenderEffect(() => {
    if (this.tafsirs.data()) {
      const title = this.tafsirsTitle()?.nativeElement;
      const asked = title?.parentElement?.querySelector(`[data-tafsir="${this.openTafsirs()}"]`);
      (asked ?? title)?.scrollIntoView({ block: 'start' });
    }
  });

  /** The words that lead to the dictionary, loaded when asked for. */
  protected readonly roots = injectQuery(() => ({
    queryKey: ['ayah-roots', this.ayah().surahNumber, this.ayah().number],
    queryFn: () => this.dictionary.getAyahRoots(this.ayah().surahNumber, this.ayah().number),
    enabled: this.showWords(),
  }));

  /** The meanings of its difficult words, loaded with them. */
  protected readonly meanings = injectQuery(() => ({
    queryKey: ['ayah-meanings', this.ayah().surahNumber, this.ayah().number],
    queryFn: () => this.meaningService.getAyahMeanings(this.ayah().surahNumber, this.ayah().number),
    enabled: this.showWords(),
  }));

  /** The books of meanings, each with whether it is open. */
  protected readonly meaningBooks = computed(() =>
    (this.meanings.data()?.books ?? []).map((book) => ({ book, open: this.foldedBook()[book.code] ?? true })),
  );

  /** Why it was revealed, loaded when asked for. */
  protected readonly causes = injectQuery(() => ({
    queryKey: ['ayah-causes', this.ayah().surahNumber, this.ayah().number],
    queryFn: () => this.causeService.getAyahCauses(this.ayah().surahNumber, this.ayah().number),
    enabled: this.showCauses(),
  }));

  /** The books that report it, each with its name in the library's address and whether it is open. */
  protected readonly causeBooks = computed(() =>
    (this.causes.data()?.books ?? []).map((book) => ({ book, list: listOf(book.source.code), open: this.foldedBook()[book.source.code] ?? true })),
  );

  /** The ayah's words, each with the entry it opens. */
  protected readonly words = computed(() => ayahWords(this.ayah(), this.roots.data()?.words ?? []));

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The first ayah to be heard: the ayah itself, or the one chosen for a range. */
  protected readonly first = computed(() => (this.extent() === 'range' ? (this.from() ?? this.ayah().number) : this.ayah().number));

  /** The last ayah to be heard in the surah; a range ends at the ayah itself until another is chosen, never before its start. */
  protected readonly last = computed(() => {
    switch (this.extent()) {
      case 'ayah':
        return this.ayah().number;
      case 'range':
        return Math.max(this.first(), this.to() ?? this.ayah().number);
      default:
        return this.surah().ayahCount;
    }
  });

  /** Whether the chosen recitation can play part of a surah (ayah files, or a surah file with timings). */
  protected readonly canRange = computed(() => {
    const r = this.recitation.data();
    return !r || r.recitation.hasTimings || r.sources.some((s) => s.kind === 'AYAH_FILE');
  });

  /** The ayah's reference, e.g. «البقرة 255», in the interface language's digits. */
  protected readonly reference = computed(() => `${surahName(this.surah(), this.settings.preferences().lang)} ${this.num(this.ayah().number)}`);

  /** The surah's ayahs, for «from ayah». */
  protected readonly fromOptions = computed<SelectOption[]>(() =>
    Array.from({ length: this.surah().ayahCount }, (_, i) => ({ value: i + 1, label: this.num(i + 1) })),
  );

  /** The ayahs from the range's first one on, for «to ayah». */
  protected readonly toOptions = computed<SelectOption[]>(() => this.fromOptions().slice(this.first() - 1));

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

  /** The note as it was when the visitor began to write: another tab may change it meanwhile. */
  protected readonly began = linkedSignal<string>(() => (this.ayah(), untracked(this.note)));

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

  /** Opens the note for writing, or closes it; what was written and not saved waits. */
  protected toggleWriting(): void {
    if (!this.writing() && this.draft() === null) {
      this.began.set(this.note());
    }
    this.writing.update((w) => !w);
  }

  /** Saves the ayah's note (an empty text removes it). */
  protected saveNote(): void {
    this.study.saveNote(this.ayah().surahNumber, this.ayah().number, this.draft() ?? this.began(), this.began());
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
   * Opens or closes a book of meanings or of causes.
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

  /** Plays from the ayah as far as was chosen, in the chosen recitation; repeated, unless it goes on to the end of the mushaf. */
  protected async listen(): Promise<void> {
    const recitation = this.recitation.data() ?? (await this.reciters.getRecitation(this.choice.id()));
    const a = this.ayah();
    if (this.canRange() && this.extent() === 'endless') {
      await this.player.playRecitation({ recitation, surah: a.surahNumber, mode: 'endless', from: a.number });
    } else if (this.canRange()) {
      await this.player.playRecitation({
        recitation,
        surah: a.surahNumber,
        mode: 'range',
        from: this.first(),
        to: this.last(),
        repeat: this.repeat(),
      });
    } else {
      await this.player.playRecitation({ recitation, surah: a.surahNumber, mode: 'surah', repeat: this.repeat() });
    }
    this.sheet().close();
  }

  /** How the visitor reads the texts: the tashkeel and the size. */
  protected readonly display = inject(TextDisplayService);

  /** Who wrote a tafsir, in Arabic. */
  protected readonly author = tafsirAuthor;

  /** Whether the tafsirs show their tashkeel. */
  protected readonly tafsirMarks = computed(() => this.display.shown('tafsir'));
}
