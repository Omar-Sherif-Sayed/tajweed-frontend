import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { PaintingComponent } from '@shared/component/business/painting/painting';
import { ChoiceComponent } from '@shared/component/general/choice/choice';
import { Direction } from '@shared/constants/directions';
import { SettingsService } from '@shared/service/settings.service';

/** One selectable direction with its current watercolour, name and four swatches. */
@Component({
  selector: 'tj-direction-card',
  imports: [ChoiceComponent, PaintingComponent, TranslatePipe],
  host: { class: 'contents' },
  template: `
    <tj-choice
      look="direction-card grid grid-rows-[auto_1fr_auto] items-center gap-2 rounded-2xl border-2 border-border bg-surface p-[5px] pb-3 text-center text-[.9rem] text-text hover:border-rule aria-pressed:border-primary aria-pressed:font-bold"
      [framed]="false" [selected]="preferences().direction === item().id" (pressed)="chosen.emit(item().id)"
    >
      <tj-painting [plain]="true" [direction]="item().id" [sizes]="sizes()" [eager]="eager()" />
      <span class="min-w-0 px-1 [overflow-wrap:anywhere]">{{ 'directions.' + item().id | translate }}</span>
      <span class="flex justify-center gap-1" aria-hidden="true">
        @for (colour of colours(); track $index) {
          <i class="size-3.5 rounded-full border border-border" [style.background]="colour"></i>
        }
      </span>
    </tj-choice>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DirectionCardComponent {
  /** The direction being previewed. */
  readonly item = input.required<Direction>();

  /** Width of this card's painting in the parent grid. */
  readonly sizes = input.required<string>();

  /** Only previews at the start of the visible grid load immediately. */
  readonly eager = input(false);

  /** Selection is saved at different stages on the two screens. */
  readonly chosen = output<string>();

  /** Preferences applied to the page. */
  protected readonly preferences = inject(SettingsService).preferences;

  /** Keep the swatches in sync with the displayed painting. */
  protected readonly colours = computed(() => this.preferences().night ? this.item().night : this.item().day);
}
