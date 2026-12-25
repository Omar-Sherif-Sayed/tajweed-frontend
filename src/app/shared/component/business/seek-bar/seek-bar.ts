import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, effect, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { LANGUAGES } from '@shared/constants/languages';
import { PlayerService } from '@shared/service/audio/player.service';
import { ReciterService } from '@shared/service/integration/reciter/reciter.service';
import { SettingsService } from '@shared/service/settings.service';
import { localClock } from '@shared/utils/digits';
import { localNumber } from '@shared/utils/quran-text';
import { decodePeaks, Loudness, Segment, segmentsOf, wavePath } from './seek-bar-shape';

/** How far an arrow key moves, in milliseconds. */
const ARROW_MS = 5_000;

/** How far Page Up and Page Down move in a recitation without timings. */
const PAGE_MS = 30_000;

/** The waits before asking again for a loudness being computed, in seconds; the last one repeats. */
const ASK_AGAIN = [2, 3, 5, 8, 13, 20, 30];

/** How many times it is asked for in all — about ten minutes. */
const ASKS = 25;

/** Each bar of the page gets its own clip. */
let nextId = 0;

/**
 * The seek bar of a surah file (F3; the author chose it on 2026-12-09): the recording's loudness, cut into one segment per
 * ayah as long as the ayah lasts, running in the page's direction like the ayahs of the mushaf. A tap or a drag seeks; the
 * ayah under the pointer is named. Until the loudness is known, and where it cannot be, the bar is plain — **never a wave
 * that is not the recording's own**. Keys: arrows 5 seconds, Page Up / Down an ayah, Home and End.
 */
@Component({
  selector: 'tj-seek-bar',
  imports: [TranslatePipe],
  templateUrl: './seek-bar.html',
  styleUrl: './seek-bar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeekBarComponent {
  /** The surah's name in the interface language. */
  readonly surahName = input.required<string>();

  /** The player. */
  private readonly player = inject(PlayerService);

  /** Gives the loudness. */
  private readonly reciters = inject(ReciterService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** The part that is pressed. */
  private readonly track = viewChild.required<ElementRef<HTMLElement>>('track');

  /** The drawing's height. */
  protected readonly height = 36;

  /** The clip that shows the played part. */
  protected readonly clipId = `tj-seek-${nextId++}`;

  /** The drawing's width, followed as the window changes. */
  protected readonly width = signal(600);

  /** The loudness of the surah playing, once known. */
  private readonly loudness = signal<Loudness | null>(null);

  /** The moment under the pointer, or `null`. */
  protected readonly preview = signal<number | null>(null);

  /** Whether the visitor is dragging. */
  private readonly dragging = signal(false);

  /** Whether the page runs right to left. */
  protected readonly rtl = computed(() => LANGUAGES.find((l) => l.code === this.settings.preferences().lang)?.dir === 'rtl');

  /** The part of the file the bar shows: the surah, or the chosen range. */
  protected readonly shown = this.player.stretch;

  /** Whether the file's length is known, so that a place on the bar is a moment of it. */
  protected readonly ready = computed(() => this.shown().endMs > this.shown().startMs);

  /** The position drawn: the pointer's while dragging, otherwise the player's. */
  protected readonly position = computed(() => {
    const at = this.dragging() ? (this.preview() ?? this.player.positionMs()) : this.player.positionMs();
    return Math.min(Math.max(at, this.shown().startMs), this.shown().endMs);
  });

  /** One segment per ayah. */
  private readonly segments = computed(() => segmentsOf(this.player.timings(), this.shown()));

  /** The lines of the wave. */
  protected readonly path = computed(() => wavePath(this.segments(), this.loudness(), this.width(), this.height));

  /** The ayah marked behind the wave: the one under the pointer, otherwise the one recited. */
  protected readonly marked = computed(() => {
    const segment = this.segmentAt(this.preview() ?? this.position());
    return this.ready() && segment?.ayah !== null ? segment : undefined;
  });

  /** The ayah and the time, for the label under the pointer and for screen readers. */
  protected readonly spoken = computed(() => {
    const at = this.preview() ?? this.position();
    const ayah = this.segmentAt(at)?.ayah;
    const time = this.clock(at - this.shown().startMs);
    return ayah ? `${this.surahName()} ${localNumber(ayah, this.settings.preferences().lang)} · ${time}` : time;
  });

  /** Where the label stands, kept inside the bar. */
  protected readonly tipLeft = computed(() => {
    const part = (this.x(this.preview() ?? 0) / this.width()) * 100;
    return `clamp(4.5rem, ${this.rtl() ? 100 - part : part}%, calc(100% - 4.5rem))`;
  });

  /** The surah whose loudness is wanted, as one text so that it changes only with the surah. */
  private readonly wanted = computed(() => {
    const now = this.player.now();
    return now?.kind === 'recitation' ? `${now.recitation.recitation.id}/${now.surah}` : '';
  });

  /** Follows the width, and asks for the loudness of each new surah. */
  constructor() {
    const destroyed = inject(DestroyRef);
    afterNextRender(() => {
      const element = this.track().nativeElement;
      const observer = new ResizeObserver(() => this.width.set(Math.max(1, element.clientWidth)));
      observer.observe(element);
      destroyed.onDestroy(() => observer.disconnect());
    });
    effect((onCleanup) => {
      const wanted = this.wanted();
      this.loudness.set(null);
      if (!wanted) {
        return;
      }
      const [recitation, surah] = wanted.split('/').map(Number);
      let timer: ReturnType<typeof setTimeout> | undefined;
      let left = false;
      const ask = async (times: number): Promise<void> => {
        const answer = await this.reciters.getWaveform(recitation, surah).catch(() => null);
        if (left || !answer) {
          return;
        }
        if (answer.status === 'READY' && answer.peaks && answer.stepMs) {
          this.loudness.set({ stepMs: answer.stepMs, peaks: decodePeaks(answer.peaks) });
        } else if (answer.status === 'COMPUTING' && times < ASKS) {
          timer = setTimeout(() => void ask(times + 1), 1000 * ASK_AGAIN[Math.min(times, ASK_AGAIN.length) - 1]);
        }
      };
      void ask(1);
      onCleanup(() => {
        left = true;
        clearTimeout(timer);
      });
    });
  }

  /**
   * A time in the interface's digits.
   *
   * @param ms milliseconds
   * @returns e.g. «٤:٠٧»
   */
  protected clock(ms: number): string {
    return localClock(ms, this.settings.preferences().lang);
  }

  /**
   * Whole seconds, for screen readers.
   *
   * @param ms milliseconds
   * @returns the seconds
   */
  protected seconds(ms: number): number {
    return Math.round(ms / 1000);
  }

  /**
   * Where a moment is on the drawing.
   *
   * @param ms the moment
   * @returns pixels from the start of the bar
   */
  protected x(ms: number): number {
    const { startMs, endMs } = this.shown();
    return endMs > startMs ? ((ms - startMs) / (endMs - startMs)) * this.width() : 0;
  }

  /**
   * A press: the drag begins, and the position follows the pointer.
   *
   * @param event the pointer
   */
  protected onDown(event: PointerEvent): void {
    if (!this.ready() || event.button !== 0) {
      return;
    }
    this.track().nativeElement.setPointerCapture(event.pointerId);
    this.dragging.set(true);
    this.preview.set(this.momentAt(event));
  }

  /**
   * The pointer moves: over the bar a mouse names the ayah; a finger does so while it drags.
   *
   * @param event the pointer
   */
  protected onMove(event: PointerEvent): void {
    if (this.ready() && (this.dragging() || event.pointerType === 'mouse')) {
      this.preview.set(this.momentAt(event));
    }
  }

  /**
   * The press ends: the player goes there.
   *
   * @param event the pointer
   */
  protected onUp(event: PointerEvent): void {
    if (this.dragging()) {
      this.player.seek(this.momentAt(event));
      this.forget();
    }
  }

  /** The pointer leaves; a drag goes on outside the bar. */
  protected onLeave(): void {
    if (!this.dragging()) {
      this.preview.set(null);
    }
  }

  /** The drag is given up (the page scrolled instead), or has ended. */
  protected forget(): void {
    this.dragging.set(false);
    this.preview.set(null);
  }

  /**
   * The keys of a slider; left and right follow the page's direction.
   *
   * @param event the key
   */
  protected onKey(event: KeyboardEvent): void {
    const target = this.ready() ? this.keyTarget(event.key) : null;
    if (target !== null) {
      event.preventDefault();
      this.player.seek(target);
    }
  }

  /**
   * Where a key leads.
   *
   * @param key the key
   * @returns the moment, or `null` for another key
   */
  private keyTarget(key: string): number | null {
    const at = this.position();
    const forward = this.rtl() ? 'ArrowLeft' : 'ArrowRight';
    const back = this.rtl() ? 'ArrowRight' : 'ArrowLeft';
    switch (key) {
      case forward:
      case 'ArrowUp':
        return at + ARROW_MS;
      case back:
      case 'ArrowDown':
        return at - ARROW_MS;
      case 'PageUp':
        return this.neighbour(1) ?? at + PAGE_MS;
      case 'PageDown':
        return this.neighbour(-1) ?? at - PAGE_MS;
      case 'Home':
        return this.shown().startMs;
      case 'End':
        return this.shown().endMs;
      default:
        return null;
    }
  }

  /**
   * The start of the ayah after or before the one recited.
   *
   * @param step 1 or -1
   * @returns its start, or `null` without timings
   */
  private neighbour(step: 1 | -1): number | null {
    const all = this.segments();
    if (all[0].ayah === null) {
      return null;
    }
    const index = all.findIndex((s) => this.position() < s.endMs);
    return all[Math.min(all.length - 1, Math.max(0, (index < 0 ? all.length - 1 : index) + step))].startMs;
  }

  /**
   * The segment of a moment.
   *
   * @param ms the moment
   * @returns the segment
   */
  private segmentAt(ms: number): Segment | undefined {
    const all = this.segments();
    return all.find((s) => ms < s.endMs) ?? all.at(-1);
  }

  /**
   * The moment under the pointer.
   *
   * @param event the pointer
   * @returns milliseconds in the file
   */
  private momentAt(event: PointerEvent): number {
    const box = this.track().nativeElement.getBoundingClientRect();
    const part = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    const { startMs, endMs } = this.shown();
    return startMs + (this.rtl() ? 1 - part : part) * (endMs - startMs);
  }
}
