import { afterRenderEffect, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { PaintingComponent } from '@shared/component/business/painting/painting';
import { DtoJuz, DtoSurah } from '@shared/schema/response/quran';
import { SettingsService } from '@shared/service/settings.service';
import { juzSurahs } from '@shared/utils/mushaf-page';
import { localNumber, surahName } from '@shared/utils/quran-text';

/**
 * Beside the printed pages (design 3): the chosen direction’s painting, and every surah read in the juz of the page —
 * the one the juz begins inside first, with «من الآية …» — each linked to the page it is read from, the surah being read
 * marked. Split from the mushaf page on 2026-12-01 (the review: the page did too many jobs). The list scrolls inside the
 * pages' height, so that a juz of many surahs never makes the pages larger (the author, 2026-12-25).
 */
@Component({
  selector: 'tj-mushaf-juz-list',
  imports: [TranslatePipe, RouterLink, PaintingComponent],
  template: `
    <tj-painting class="shrink-0" [plain]="true" sizes="224px" />
    @if (juz(); as j) {
      <h2 class="mt-4 font-heading text-base font-bold text-ink">{{ 'quran.juz' | translate: { n: num(j) } }}</h2>
      <ul #surahList class="mt-1 min-h-0 flex-1 overflow-y-auto overscroll-contain pe-2 text-sm">
        @for (s of list(); track s.number) {
          <li>
            <a
              [routerLink]="['/', lang(), 'quran', 'page', s.page]"
              [attr.aria-current]="s.number === current() ? 'true' : null"
              class="flex items-center justify-between border-b border-border px-0.5 py-1.5"
              [class.font-bold]="s.number === current()"
              [class.text-ink]="s.number === current()"
            >
              <span>
                @if (s.number === current()) {
                  <span class="me-1.5 inline-block size-1.5 rounded-full bg-dot align-middle"></span>
                }
                {{ num(s.number) }} · {{ nameOf(s.number) }}
                @if (s.fromAyah) {
                  <span class="text-xs text-muted">· {{ 'player.from' | translate }} {{ num(s.fromAyah) }}</span>
                }
              </span>
              <span class="text-muted">{{ num(s.page) }}</span>
            </a>
          </li>
        }
      </ul>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MushafJuzListComponent {
  /** The juz of the page shown, or `null` while it loads. */
  readonly juz = input<number | null>(null);

  /** The 30 juz, or `undefined` while they load. */
  readonly juzs = input<readonly DtoJuz[] | undefined>(undefined);

  /** The 114 surahs, or `undefined` while they load. */
  readonly surahs = input<readonly DtoSurah[] | undefined>(undefined);

  /** The surah being read, marked in the list. */
  readonly current = input<number | null>(null);

  /** The interface language and the colour direction. */
  private readonly settings = inject(SettingsService);

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** The surahs read in the juz. */
  protected readonly list = computed(() => {
    const juz = this.juz();
    const juzs = this.juzs();
    const surahs = this.surahs();
    return juz && juzs && surahs ? juzSurahs(juz, juzs, surahs) : [];
  });

  /** The scrolled list. */
  private readonly surahList = viewChild<ElementRef<HTMLElement>>('surahList');

  /** Keeps the surah being read in sight inside the list; the page itself is not scrolled. */
  constructor() {
    afterRenderEffect(() => {
      this.list();
      this.current();
      const box = this.surahList()?.nativeElement;
      const row = box?.querySelector<HTMLElement>('[aria-current]');
      if (box && row) {
        const from = row.getBoundingClientRect().top - box.getBoundingClientRect().top;
        if (from < 0 || from + row.offsetHeight > box.clientHeight) {
          box.scrollTop += from - (box.clientHeight - row.offsetHeight) / 2;
        }
      }
    });
  }

  /**
   * A surah's name in the interface language.
   *
   * @param n - the surah
   * @returns its name
   */
  protected nameOf(n: number): string {
    const s = this.surahs()?.find((x) => x.number === n);
    return s ? surahName(s, this.lang()) : localNumber(n, this.lang());
  }

  /**
   * A number in the interface language.
   *
   * @param n - the number
   * @returns the number, formatted
   */
  protected num(n: number): string {
    return localNumber(n, this.lang());
  }
}
