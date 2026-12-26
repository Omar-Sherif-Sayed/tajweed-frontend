import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { IconComponent } from '@shared/component/general/icon/icon';

/** A stage of a drawing: an icon, a name where it has one, and a line. */
export interface FlowStage {
  /** The icon's name. */
  readonly icon: string;
  /** The key of its name. */
  readonly title?: string;
  /** The key of its line. */
  readonly text: string;
}

/** A drawing of stages one after another, joined by arrows: side by side on a wide page, one under another on a phone. */
@Component({
  selector: 'tj-how-flow',
  imports: [TranslatePipe, IconComponent],
  template: `
    <ol class="flex flex-col items-stretch md:flex-row">
      @for (s of stages(); track s.text) {
        @if (!$first) {
          <li aria-hidden="true" class="grid shrink-0 place-items-center text-dot">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="size-9 rotate-90 p-1 md:rotate-0 rtl:md:-scale-x-100">
              <path d="M3 12H21M14 5L21 12L14 19" />
            </svg>
          </li>
        }
        <li class="min-w-0 flex-1 rounded-2xl border border-border bg-surface p-4 text-center">
          <span class="mx-auto grid size-12 place-items-center rounded-full bg-dotsoft text-ink"><tj-icon [name]="s.icon" class="size-6" /></span>
          @if (s.title) {
            <h3 class="design-name mt-2">{{ s.title | translate }}</h3>
          }
          <p class="mt-1 text-sm">{{ s.text | translate }}</p>
        </li>
      }
    </ol>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HowFlowComponent {
  /** The stages, in order. */
  readonly stages = input.required<readonly FlowStage[]>();
}
