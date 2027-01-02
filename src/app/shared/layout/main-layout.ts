import { afterNextRender, ChangeDetectionStrategy, Component, computed, DestroyRef, ElementRef, inject, viewChild } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { NotKeptComponent } from '@shared/component/business/not-kept/not-kept';
import { PlayerBarComponent } from '@shared/component/business/player-bar/player-bar';
import { ButtonComponent } from '@shared/component/general/button/button';
import { ChoiceComponent } from '@shared/component/general/choice/choice';
import { IconComponent } from '@shared/component/general/icon/icon';
import { LogoMarkComponent } from '@shared/component/general/icon/logo-mark';
import { HijriService } from '@shared/service/hijri.service';
import { MinuteClock } from '@shared/service/minute-clock.service';
import { SettingsService } from '@shared/service/settings.service';
import { dateFormat } from '@shared/utils/dates';

/** A single set of links moves to the foot of narrow screens. */
const LINKS = [
  { path: '', key: 'nav.home', icon: 'home' },
  { path: 'quran', key: 'nav.quran', icon: 'book' },
  { path: 'recitation', key: 'nav.recitation', icon: 'ear' },
  { path: 'sections', key: 'sections.title', icon: 'd3-all' },
] as const;

/** The shared header, responsive navigation and persistent player. */
@Component({
  selector: 'tj-main-layout',
  imports: [ButtonComponent, RouterOutlet, RouterLink, RouterLinkActive, TranslatePipe, IconComponent, LogoMarkComponent, PlayerBarComponent, ChoiceComponent, NotKeptComponent],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MainLayoutComponent {
  /** The visitor's language and appearance. */
  private readonly settings = inject(SettingsService);

  /** Language of all internal links. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /** Which appearance is in use. */
  protected readonly night = computed(() => this.settings.preferences().night);

  /** The main destinations. */
  protected readonly links = LINKS;

  /** Calendar with the visitor's day adjustment. */
  private readonly hijri = inject(HijriService);

  /** Browser-local clock. */
  private readonly now = inject(MinuteClock).now;

  /** Today's Hijri date after hydration. */
  protected readonly date = computed(() => {
    const now = this.now();
    return now ? this.hijri.format(now, this.lang()) : '';
  });

  /** Time in the current language. */
  protected readonly time = computed(() => {
    const now = this.now();
    return now ? dateFormat(this.lang(), { hour: 'numeric', minute: '2-digit' }).format(now) : '';
  });

  /** The top bar. */
  private readonly top = viewChild.required<ElementRef<HTMLElement>>('top');

  /** Navigation height varies with the script and zoom. */
  private readonly nav = viewChild.required<ElementRef<HTMLElement>>('nav');

  /** The player may grow when credits wrap. */
  private readonly bar = viewChild.required<PlayerBarComponent, ElementRef<HTMLElement>>('bar', { read: ElementRef });

  /** Reserve the actual heights of the fixed bars, also when tabbing to an off-screen link. */
  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const header = this.top().nativeElement;
      const nav = this.nav().nativeElement;
      const bar = this.bar().nativeElement;
      const root = header.ownerDocument.documentElement;
      const observer = new ResizeObserver(() => {
        const dock = getComputedStyle(nav).position === 'fixed' ? nav.offsetHeight : 0;
        const space = dock + bar.offsetHeight;
        bar.style.bottom = dock + 'px';
        root.style.setProperty('--bar-space', space + 'px');
        root.style.scrollPaddingBlock = (header.offsetHeight + 8) + 'px ' + (space + 8) + 'px';
      });
      for (const el of [header, nav, bar]) observer.observe(el);
      destroy.onDestroy(() => {
        observer.disconnect();
        root.style.removeProperty('--bar-space');
        root.style.removeProperty('scroll-padding-block');
      });
    });
  }

  /** Apply and remember the other theme without changing the direction. */
  protected toggleTheme(): void {
    this.settings.useAppearance(this.settings.preferences().direction, !this.night());
    this.settings.save();
  }
}
