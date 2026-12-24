import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DIRECTIONS } from '@shared/constants/directions';
import { SettingsService } from '@shared/service/settings.service';

/** A decorative watercolour. The preference cookie chooses the same image on the server and the client. */
@Component({
  selector: 'tj-painting',
  template: `
    <img
      [src]="base() + '-768.webp'"
      [attr.srcset]="sources()"
      [attr.sizes]="sizes()"
      width="1536"
      height="512"
      alt=""
      [attr.loading]="priority() ? 'eager' : 'lazy'"
      [attr.fetchpriority]="priority() ? 'high' : 'auto'"
    />
  `,
  styles: `
    :host, img { display: block; width: 100%; aspect-ratio: 3 / 1; }
    img {
      height: auto;
      mask-image: linear-gradient(90deg, transparent, #000 10%, #000 90%, transparent),
                  linear-gradient(transparent, #000 12%, #000 86%, transparent);
      mask-composite: intersect;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaintingComponent {
  /** The size of the slot in the containing page. */
  readonly sizes = input.required<string>();

  /** Only the main painting above the fold gets priority. */
  readonly priority = input(false);

  /** A specific direction for a preview, otherwise the saved direction. */
  readonly direction = input<string>();

  /** The current appearance. */
  private readonly settings = inject(SettingsService);

  /** Local filenames come only from the design catalogue. */
  protected readonly base = computed(() => {
    const prefs = this.settings.preferences();
    const id = this.direction() ?? prefs.direction;
    const painting = DIRECTIONS.find((item) => item.id === id) ?? DIRECTIONS[0];
    return '/paintings/' + painting.painting + (prefs.night ? '-night' : '-day');
  });

  /** The browser chooses one size using the viewport and device density. */
  protected readonly sources = computed(() =>
    [384, 768, 1536].map((width) => this.base() + '-' + width + '.webp ' + width + 'w').join(', '),
  );
}
