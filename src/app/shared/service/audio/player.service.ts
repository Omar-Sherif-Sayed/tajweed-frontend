import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { DtoRadioStation, DtoRadioStream } from '@shared/schema/response/radio';
import { DtoAudioSource, DtoAyahTiming } from '@shared/schema/response/reciter';
import { DtoSurah } from '@shared/schema/response/quran';
import { QuranService } from '@shared/service/integration/quran/quran.service';
import { ReciterService } from '@shared/service/integration/reciter/reciter.service';
import { mediaMetadata, setupMediaSession } from './media-session';
import { ayahAt, fillTemplate, nextSurah, orderSources, stretchOf } from './playback-plan';
import { NowChange, NowPlaying, PlayerStatus, RecitationRequest, Source } from './player-types';
import { SourceFailover } from './source-failover';
import { OPENING_MS, StallWatch } from './stall-watch';

export type { NowPlaying, PlayerStatus, RecitationMode, RecitationRequest } from './player-types';

/** How long without sound or data, when the network comes back, before the player asks anew: a shorter silence ends by itself. */
const QUIET_MS = 1500;

/** How much may be missing at the end of a surah file that is still taken as whole. */
const END_MS = 1500;

/** How long the timings of a surah are waited for: without an answer it is heard without them. */
const TIMINGS_MS = 8000;

/**
 * The one audio player of the application, implementing resilient playback (F11, AGENTS.md §8.3, client guide §5):
 * every recitation and station has its sources in order; on an error the same source is tried again with a growing
 * delay (capped at 30 s), then the next, round and round, **without limit**, until the visitor stops it; when the
 * network comes back it retries at once; a file resumes where it stopped, a radio at the live point; the screen shows
 * «جارٍ إعادة الاتصال…». A failure is an error of the browser, a stream that ends, a surah file cut short, and a silence the
 * browser says nothing of ({@link StallWatch}): whatever was playing comes back by itself (the author, 2027-01-01). Recitations play one surah, a range (with repeat), or to the end of the Quran and again from
 * Al-Fatihah, forever (F3). Audio streams straight from its source, never through our server. In the browser only.
 *
 * Since 2026-12-01 (the review) the rule of retrying lives in {@link SourceFailover}, the lock screen in
 * `media-session.ts` and the types in `player-types.ts`; this service holds the audio element and the recitation.
 */
@Injectable({ providedIn: 'root' })
export class PlayerService {
  /** Whether this runs in the browser (no audio on the server). */
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));

  /** The page. */
  private readonly document = inject(DOCUMENT);

  /** The recitations' timings. */
  private readonly reciters = inject(ReciterService);

  /** The surahs' ayah counts. */
  private readonly quran = inject(QuranService);

  /** What the player is doing. */
  readonly status = signal<PlayerStatus>('idle');

  /** What is playing, or `null`. */
  readonly now = signal<NowPlaying | null>(null);

  /** Whether something is loaded (playing, paused or reconnecting). */
  readonly active = computed(() => this.now() !== null);

  /** What kind of file is playing — a surah file has a seek bar, an ayah file and a station do not. */
  private readonly fileKind = signal<Source['kind'] | null>(null);

  /** Where the surah file is, in milliseconds. */
  readonly positionMs = signal(0);

  /** How long the surah file lasts, once the browser knows. */
  private readonly durationMs = signal<number | null>(null);

  /** The timings of the surah being played (surah files), when the recitation has them. */
  readonly timings = signal<readonly DtoAyahTiming[]>([]);

  /** The recitation request being played. */
  private readonly request = signal<Required<RecitationRequest> | null>(null);

  /** Whether the seek bar applies: a surah file is playing. */
  readonly seekable = computed(() => this.now()?.kind === 'recitation' && this.fileKind() === 'SURAH_FILE');

  /** The part of the surah file that is played: all of it, or the chosen range. Empty until its length is known. */
  readonly stretch = computed(() => {
    const req = this.request();
    const range = req?.mode === 'range' ? { from: req.from, to: req.to } : null;
    return stretchOf(this.timings(), this.durationMs(), range);
  }, { equal: (a, b) => a.startMs === b.startMs && a.endMs === b.endMs });

  /** The audio element, made on first use. */
  private audio: HTMLAudioElement | null = null;

  /** The sources of the item playing and the rule of retrying them (F11). */
  private readonly failover = new SourceFailover<Source>((from, to) => this.switched(from, to));

  /** Notices a sound that stopped without an error. */
  private readonly watch = new StallWatch(() => this.fail());

  /** Where the surah file last ended too early, or `null`. */
  private cutMs: number | null = null;

  /** Whether the surah playing has timings that could not be fetched. */
  private timingsMissing = false;

  /** Where to resume a surah file after a failure, in milliseconds. */
  private resumeMs: number | null = null;

  /** The last position reached in the surah file playing, in milliseconds — where a failure resumes. */
  private lastMs = 0;

  /** How many more times the surah or range is played after this one. */
  private repeatsLeft = 0;

  /** The surahs, for their ayah counts. */
  private surahList: Promise<DtoSurah[]> | null = null;

  /** Increased on every new item, so the answers of an older one are ignored. */
  private generation = 0;

  /** Set while the end of a surah or range is handled, so `timeupdate` does not handle it twice. */
  private ending = false;

  /**
   * Plays a recitation.
   *
   * @param req what to play
   */
  async playRecitation(req: RecitationRequest): Promise<void> {
    if (!this.browser) {
      return;
    }
    const surahs = await this.surahs();
    const count = surahs.find((s) => s.number === req.surah)?.ayahCount ?? 1;
    const request = {
      ...req,
      from: req.mode === 'surah' ? 1 : Math.max(1, req.from ?? 1),
      to: req.mode === 'range' ? Math.min(count, req.to ?? count) : count,
      repeat: Math.max(1, req.repeat ?? 1),
    };
    this.request.set(request);
    this.repeatsLeft = request.repeat - 1;
    this.startItem(orderSources(req.recitation.sources).map((s: DtoAudioSource) => ({ kind: s.kind, url: s.urlTemplate })));
    this.now.set({ kind: 'recitation', recitation: req.recitation, mode: req.mode, surah: req.surah, ayah: request.from });
    await this.loadSurah(req.surah, request.from);
  }

  /**
   * Plays a radio station, at the live point.
   *
   * @param station the station
   */
  playRadio(station: DtoRadioStation): void {
    if (!this.browser) {
      return;
    }
    this.request.set(null);
    this.timings.set([]);
    this.startItem(orderSources(station.streams).map((s: DtoRadioStream) => ({ kind: 'STREAM' as const, url: s.url })));
    this.now.set({ kind: 'radio', station });
    this.load();
  }

  /** Pauses. */
  pause(): void {
    this.failover.clear();
    this.watch.stop();
    this.audio?.pause();
    if (this.now()) {
      this.status.set('paused');
    }
  }

  /** Resumes after a pause — a radio at the live point. */
  resume(): void {
    const now = this.now();
    const request = this.request();
    if (!now) {
      return;
    }
    if (now.kind === 'radio') {
      this.load();
    } else if (this.ending && request) {
      // The surah or range had ended: play it again from its start.
      this.repeatsLeft = request.repeat - 1;
      void this.loadSurah(now.surah, request.from);
    } else if (this.audio?.error || this.failover.failures > 0) {
      // It failed before or during the pause: the file is asked for again, from where it stopped.
      this.resumeMs ??= this.lastMs || null;
      this.load();
    } else {
      this.status.set('loading');
      this.watch.start(OPENING_MS);
      void this.audio?.play().catch((e: unknown) => this.refused(e));
    }
  }

  /** Stops and forgets what was playing. */
  stop(): void {
    this.generation++;
    this.failover.clear();
    this.watch.stop();
    if (this.audio) {
      this.audio.pause();
      this.audio.removeAttribute('src');
      this.audio.load();
    }
    this.request.set(null);
    this.now.set(null);
    this.status.set('idle');
  }

  /**
   * Goes to a moment of the surah file (the seek bar), playing or paused, also while it is still loading.
   *
   * @param ms the moment; kept inside what is being played
   */
  seek(ms: number): void {
    const { startMs, endMs } = this.stretch();
    if (!this.audio || !this.seekable() || endMs <= startMs) {
      return;
    }
    // A little before the end, so that the end is reached by playing and the next surah or the repeat follows.
    const at = Math.max(startMs, Math.min(ms, endMs - 300));
    this.ending = false;
    this.lastMs = at;
    this.positionMs.set(at);
    if (this.audio.readyState >= HTMLMediaElement.HAVE_METADATA) {
      this.audio.currentTime = at / 1000;
    } else {
      this.resumeMs = at;
    }
    const ayah = ayahAt(this.timings(), at);
    if (ayah !== null) {
      this.setNow({ ayah });
    }
  }

  /** Goes to the next surah (endless and surah modes). */
  async nextTrack(): Promise<void> {
    const req = this.request();
    const now = this.now();
    if (!req || now?.kind !== 'recitation') {
      return;
    }
    const next = nextSurah(now.surah, req.recitation.surahs);
    if (next !== null) {
      await this.playRecitation({ ...req, surah: next, mode: req.mode === 'range' ? 'surah' : req.mode, from: 1 });
    }
  }

  // -------------------------------------------------------------------------------------------------------------
  // Loading and the events of the audio element
  // -------------------------------------------------------------------------------------------------------------

  /**
   * Begins a new item: its sources, no failures, and the old item's answers forgotten.
   *
   * @param sources the item's sources, in order
   */
  private startItem(sources: readonly Source[]): void {
    this.generation++;
    this.failover.start(sources);
    this.resumeMs = null;
    this.ensureAudio();
  }

  /**
   * Prepares a surah: its timings when a surah file will be played, then plays from an ayah.
   *
   * @param surah the surah
   * @param ayah the ayah to start at
   */
  private async loadSurah(surah: number, ayah: number): Promise<void> {
    const gen = this.generation;
    this.timings.set([]);
    await this.readTimings(surah);
    if (gen !== this.generation) {
      return;
    }
    this.setNow({ surah, ayah });
    this.resumeMs = this.startMsOf(ayah);
    this.lastMs = 0;
    this.cutMs = null;
    this.durationMs.set(null);
    this.positionMs.set(this.resumeMs ?? 0);
    this.load();
  }

  /**
   * Fetches the timings of a surah, when the recitation has them and a surah file may be played. Without them the surah is
   * still heard; they are asked for again when the player tries again.
   *
   * @param surah the surah
   */
  private async readTimings(surah: number): Promise<void> {
    const gen = this.generation;
    const recitation = this.request()?.recitation.recitation;
    this.timingsMissing = false;
    if (!recitation?.hasTimings || !this.failover.sources.some((s) => s.kind === 'SURAH_FILE')) {
      return;
    }
    try {
      const { timings } = await Promise.race([
        this.reciters.getTimings(recitation.id, surah),
        new Promise<never>((_, late) => setTimeout(() => late(new Error('no answer')), TIMINGS_MS)),
      ]);
      if (gen === this.generation) {
        this.timings.set(timings);
      }
    } catch {
      this.timingsMissing = gen === this.generation;
    }
  }

  /** Plays the current item on the current source. */
  private load(): void {
    const audio = this.ensureAudio();
    const source = this.failover.source;
    if (!audio || !source) {
      return;
    }
    const now = this.now();
    let url = source.url;
    if (now?.kind === 'recitation') {
      url = source.kind === 'AYAH_FILE' ? fillTemplate(source.url, now.surah, Math.max(1, now.ayah ?? 1)) : fillTemplate(source.url, now.surah);
    }
    this.fileKind.set(source.kind);
    this.status.set(this.failover.failures > 0 ? 'reconnecting' : 'loading');
    this.ending = false;
    this.watch.start(OPENING_MS);
    audio.src = url;
    audio.load();
    void audio.play().catch((e: unknown) => this.refused(e));
    mediaMetadata(this.document.defaultView, this.now());
  }

  /**
   * The browser did not play. A refusal to play without a press of the visitor leaves it paused; for the rest an error event
   * follows, or the silence is noticed.
   *
   * @param reason what the browser says
   */
  private refused(reason: unknown): void {
    if ((reason as { name?: string } | null)?.name === 'NotAllowedError' && this.now()) {
      this.pause();
    }
  }

  /** Makes the audio element and listens to it, once. */
  private ensureAudio(): HTMLAudioElement | null {
    if (!this.browser) {
      return null;
    }
    if (this.audio) {
      return this.audio;
    }
    const audio = this.document.createElement('audio');
    audio.preload = 'auto';
    audio.addEventListener('loadedmetadata', () => this.onMetadata());
    audio.addEventListener('durationchange', () => this.onDuration());
    audio.addEventListener('playing', () => this.onPlaying());
    audio.addEventListener('timeupdate', () => this.onTime());
    audio.addEventListener('progress', () => this.watch.alive());
    audio.addEventListener('waiting', () => this.onWaiting());
    audio.addEventListener('pause', () => this.onPaused());
    audio.addEventListener('ended', () => this.onFileEnded());
    audio.addEventListener('error', () => this.fail());
    this.document.defaultView?.addEventListener('online', () => this.onOnline());
    this.audio = audio;
    setupMediaSession(this.document.defaultView, {
      play: () => this.resume(),
      pause: () => this.pause(),
      stop: () => this.stop(),
      next: () => void this.nextTrack(),
    });
    return audio;
  }

  /** Seeks a surah file to where it should start or resume. */
  private onMetadata(): void {
    if (this.audio && this.failover.source?.kind === 'SURAH_FILE' && this.resumeMs) {
      this.audio.currentTime = this.resumeMs / 1000;
    }
    this.resumeMs = null;
  }

  /** The browser learnt how long the surah file is; a failing address resets it, and what was known is kept. */
  private onDuration(): void {
    const seconds = this.audio?.duration ?? NaN;
    if (this.failover.source?.kind === 'SURAH_FILE' && Number.isFinite(seconds) && seconds > 0) {
      this.durationMs.set(seconds * 1000);
    }
  }

  /** Playing: the failures are over. */
  private onPlaying(): void {
    this.failover.playing();
    this.watch.start();
    this.status.set('playing');
  }

  /** The sound waits for data. Without a network none will come: the visitor is told at once. */
  private onWaiting(): void {
    if (this.offline() && this.status() === 'playing') {
      this.fail();
    }
  }

  /** The device paused the sound itself (a call, the earphones taken out): it is not a failure, and not started again. */
  private onPaused(): void {
    if (this.audio?.paused && !this.audio.ended && !this.ending && this.status() === 'playing') {
      this.pause();
    }
  }

  /** What was playing ended: a stream never ends by itself, and a surah file cut short did not end. */
  private onFileEnded(): void {
    if (this.now()?.kind === 'radio' || this.cutShort()) {
      this.fail();
    } else {
      void this.onEnded();
    }
  }

  /**
   * Whether a surah file ended too early: a connection that is cut can look like the end of the file. A file that ends twice at
   * the same place is as long as that.
   *
   * @returns `true` when its timings say so; without timings, when there is no network
   */
  private cutShort(): boolean {
    if (this.failover.source?.kind !== 'SURAH_FILE' || this.ending) {
      return false;
    }
    const last = this.timings().at(-1);
    const offline = this.offline();
    const short = last ? this.lastMs + END_MS < (offline ? last.endMs : last.startMs) : offline;
    const again = this.cutMs !== null && Math.abs(this.cutMs - this.lastMs) < END_MS;
    this.cutMs = short ? this.lastMs : null;
    return short && (offline || !again);
  }

  /**
   * Whether the device says that it has no network.
   *
   * @returns `true` when it surely has none
   */
  private offline(): boolean {
    return this.document.defaultView?.navigator.onLine === false;
  }

  /** Follows the ayah in a surah file, and ends a range at its last ayah. */
  private onTime(): void {
    const now = this.now();
    const source = this.failover.source;
    this.watch.alive();
    // A failing address resets the element to 0 before its error: that 0 is not a position reached.
    if (this.audio && source?.kind === 'SURAH_FILE' && this.status() === 'playing' && this.audio.currentTime > 0) {
      this.lastMs = this.audio.currentTime * 1000;
      this.positionMs.set(this.lastMs);
    }
    if (
      !this.audio ||
      this.ending ||
      this.status() === 'paused' ||
      now?.kind !== 'recitation' ||
      source?.kind !== 'SURAH_FILE' ||
      this.timings().length === 0
    ) {
      return;
    }
    const ms = this.audio.currentTime * 1000;
    const req = this.request();
    const last = this.timings().find((t) => t.ayah === req?.to);
    if (req && req.mode === 'range' && last && ms >= last.endMs) {
      void this.onEnded();
      return;
    }
    const ayah = ayahAt(this.timings(), ms);
    if (ayah !== null && ayah !== now.ayah) {
      this.setNow({ ayah });
    }
  }

  /** An ayah file ended: the next ayah; a surah or a range ended: repeat, the next surah, or stop. */
  private async onEnded(): Promise<void> {
    const now = this.now();
    const req = this.request();
    if (now?.kind !== 'recitation' || !req || this.ending) {
      return;
    }
    this.ending = true;
    this.watch.stop();
    const source = this.failover.source;
    const lastAyah = await this.lastAyah(now.surah);
    if (source?.kind === 'AYAH_FILE' && (now.ayah ?? 1) < lastAyah) {
      this.setNow({ ayah: (now.ayah ?? 1) + 1 });
      this.load();
      return;
    }
    if (this.repeatsLeft > 0) {
      this.repeatsLeft--;
      await this.loadSurah(now.surah, req.from);
      return;
    }
    if (req.mode === 'endless') {
      const next = nextSurah(now.surah, req.recitation.surahs);
      if (next !== null) {
        this.request.set({ ...req, from: 1, to: await this.lastAyah(next) });
        this.repeatsLeft = req.repeat - 1;
        await this.loadSurah(next, 1);
        return;
      }
    }
    this.audio?.pause();
    this.status.set('paused');
    // The last ayah heard stays the one shown: its tint, and where «go to the ayah» leads (the author, 2026-12-28).
    this.setNow({ ayah: lastAyah });
  }

  /** A failure: remember where it stopped, then let the failover try again — without limit. */
  private fail(): void {
    if (!this.now() || this.status() === 'paused') {
      return;
    }
    if (this.audio && this.failover.source?.kind === 'SURAH_FILE') {
      const ms = Math.max(this.audio.currentTime * 1000, this.lastMs);
      if (ms > 0) {
        this.resumeMs = ms;
      }
    }
    this.status.set('reconnecting');
    this.watch.stop();
    this.failover.fail();
  }

  /** The network is back: try at once (AGENTS.md §8.3), also when the sound fell silent and the browser has not said so. */
  private onOnline(): void {
    if (this.status() !== 'reconnecting' && this.watch.quietMs() > QUIET_MS) {
      this.fail();
    }
    if (this.status() === 'reconnecting') {
      this.failover.retryNow();
    }
  }

  /**
   * Plays on the source the failover chose; a surah file resumes at the position, an ayah file at the ayah (client
   * guide §5 rule 5).
   *
   * @param from the source left
   * @param to the source to play
   */
  private switched(from: Source | undefined, to: Source): void {
    if (from?.kind === 'AYAH_FILE' && to.kind === 'SURAH_FILE') {
      const now = this.now();
      this.resumeMs = now?.kind === 'recitation' ? this.startMsOf(now.ayah ?? 1) : null;
    }
    if (this.timingsMissing) {
      void this.loadWithTimings();
    } else {
      this.load();
    }
  }

  /** Tries again for a surah whose timings could not be fetched: with them it starts at its ayah and is followed. */
  private async loadWithTimings(): Promise<void> {
    const now = this.now();
    const gen = this.generation;
    if (now?.kind !== 'recitation') {
      return;
    }
    await this.readTimings(now.surah);
    // Paused, stopped or changed meanwhile: nothing more to do.
    if (gen === this.generation && this.status() === 'reconnecting') {
      this.resumeMs ??= this.startMsOf(now.ayah ?? 1);
      this.load();
    }
  }

  // -------------------------------------------------------------------------------------------------------------
  // Helpers
  // -------------------------------------------------------------------------------------------------------------

  /**
   * Updates the surah or ayah of the recitation playing.
   *
   * @param change the new surah and / or ayah
   */
  private setNow(change: NowChange): void {
    const now = this.now();
    if (now?.kind === 'recitation') {
      this.now.set({ ...now, ...change });
    }
  }

  /**
   * Where an ayah starts in the surah file, from the timings.
   *
   * @param ayah the ayah
   * @returns milliseconds, or `null` without timings (the file starts at its beginning)
   */
  private startMsOf(ayah: number): number | null {
    if (ayah <= 1) {
      return null;
    }
    return this.timings().find((t) => t.ayah === ayah)?.startMs ?? null;
  }

  /**
   * The last ayah to play in a surah: the range's end, or the surah's last.
   *
   * @param surah the surah
   * @returns the ayah
   */
  private async lastAyah(surah: number): Promise<number> {
    const req = this.request();
    if (req?.mode === 'range') {
      return req.to;
    }
    return (await this.surahs()).find((s) => s.number === surah)?.ayahCount ?? 1;
  }

  /**
   * The surahs, fetched once.
   *
   * @returns the surahs
   */
  private surahs(): Promise<DtoSurah[]> {
    this.surahList ??= this.quran.getSurahs().catch((e: unknown) => {
      this.surahList = null;
      throw e;
    });
    return this.surahList;
  }
}
