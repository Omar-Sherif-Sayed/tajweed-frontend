import {
  afterRenderEffect, ChangeDetectionStrategy, Component, computed, ElementRef, inject, input, linkedSignal, viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { PaintingComponent } from '@shared/component/business/painting/painting';
import { ChoiceComponent } from '@shared/component/general/choice/choice';
import { LogoMarkComponent } from '@shared/component/general/icon/logo-mark';
import REASONS from '@shared/constants/design-reasons.json';
import { DIRECTIONS } from '@shared/constants/directions';
import { AppInfoService } from '@shared/service/integration/appinfo/appinfo.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber, reportLink } from '@shared/utils/quran-text';
import { AyahReference, WhyAyahComponent } from './why-ayah';

/** Painting geometry and references exported by the designer. Coordinates use a 360 by 120 canvas. */
interface Reason {
  /** Ordered colour roles on this painting. */
  readonly roles: readonly string[];
  /** Key of the approved note in the current language. */
  readonly note: string;
  /** The day palette of the preview. */
  readonly day: Readonly<Record<string, string>>;
  /** The night palette of the preview. */
  readonly night: Readonly<Record<string, string>>;
  /** Separate coordinates for each theme and role. */
  readonly points: Readonly<Record<'day' | 'night', Readonly<Record<string, readonly number[]>>>>;
  /** References to fetch individually, never ayah text. */
  readonly references: readonly AyahReference[];
  /** Book, number and optional subject key, with no hadith text. */
  readonly hadith: readonly HadithReference[];
}

/** A design source from a named collection. */
interface HadithReference {
  /** The book key suffix from the design. */
  readonly book: string;
  /** The hadith number in this book. */
  readonly n: number;
  /** Optional translated subject key. */
  readonly subject: string | null;
}

/** F19 explains a direction without changing the visitor's chosen palette. */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-why',
  imports: [TranslatePipe, RouterLink, ChoiceComponent, PaintingComponent, LogoMarkComponent, WhyAyahComponent],
  templateUrl: './why.html',
  styleUrl: './why.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class WhyComponent {
  /** Validated by the route matcher. */
  readonly direction = input.required<keyof typeof REASONS>();

  /** All directions, in the same order as Settings. */
  protected readonly directions = DIRECTIONS;

  /** The palette applied to the rest of the site. */
  private readonly preferences = inject(SettingsService).preferences;

  /** Language of links, numbers and source details. */
  protected readonly lang = computed(() => this.preferences().lang);

  /** The preview follows day and night, independently of the active site direction. */
  protected readonly theme = computed(() => this.preferences().night ? 'night' : 'day');

  /** The lazy manifest holds no Quran text. */
  protected readonly reason = computed<Reason>(() => REASONS[this.direction()]);

  /** Reset to the first role whenever a different painting opens. */
  protected readonly selected = linkedSignal(() => this.reason().roles[0]);

  /** The selected painting's colour values. */
  protected readonly colours = computed(() => this.reason()[this.theme()]);

  /** The reference coordinates never mirror, including in Arabic. */
  protected readonly points = computed(() => this.reason().roles.map((role) => {
    const [x, y] = this.reason().points[this.theme()][role];
    return { role, x: x / 360 * 100, y: y / 120 * 100 };
  }));

  /** Metadata only, using the same source catalogue as the Sources page. */
  private readonly info = inject(AppInfoService);

  /** The source and licence for the displayed text. */
  private readonly content = injectQuery(() => ({
    queryKey: ['content-version', this.lang()],
    queryFn: () => this.info.getContentVersion(),
    enabled: this.reason().references.length > 0,
  }));

  /** Use the official credit and licence, with a link to Sources if the catalogue is unavailable. */
  protected readonly source = computed(() => this.content.data()?.sources.find((item) => item.code === 'TANZIL_UTHMANI'));

  /** Report a problem with the current design or references. */
  protected readonly report = computed(() => reportLink('Design ' + this.direction()));

  /** The strip scrolls horizontally, independently of the page. */
  private readonly strip = viewChild.required<ElementRef<HTMLElement>>('strip');

  /** Centre the current chip on direct entry and subsequent in-page navigation. */
  constructor() {
    afterRenderEffect((onCleanup) => {
      const id = this.direction();
      const strip = this.strip().nativeElement;
      const chip = strip.querySelector<HTMLElement>(`[data-direction-id="${id}"]`);
      if (!chip) return;

      /** Re-centre when the viewport or the script's font changes the available space. */
      const centre = (): void => {
        const box = strip.getBoundingClientRect();
        const target = chip.getBoundingClientRect();
        strip.scrollBy({ left: target.x - box.x + (target.width - box.width) / 2 });
      };
      const observer = new ResizeObserver(centre);
      observer.observe(strip);
      observer.observe(chip);
      onCleanup(() => observer.disconnect());
    });
  }

  /**
   * Keep the whole focused name visible when tabbing along the strip. Leave pointer clicks in place.
   *
   * @param chip the direction link receiving focus
   */
  protected reveal(chip: HTMLElement): void {
    if (chip.matches(':focus-visible')) {
      chip.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  /**
   * Localise a reference number using the existing web convention.
   *
   * @param n the hadith number
   * @returns the localised number
   */
  protected num(n: number): string {
    return localNumber(n, this.lang());
  }
}
