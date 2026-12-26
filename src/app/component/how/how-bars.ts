import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

/** A row of a chart. */
export interface BarRow {
  /** What is counted. */
  readonly name: string;
  /** The language of its name, when it is not the page's. */
  readonly lang?: string;
  /** How many. */
  readonly value: number;
  /** The number as the interface writes it. */
  readonly shown: string;
}

/** A bar chart that is a table as well: a name, its bar and its number on each row. All bars are one measure, so they have one colour and no legend. */
@Component({
  selector: 'tj-how-bars',
  template: `
    <table class="w-full border-collapse" [attr.aria-label]="label()">
      <tbody>
        @for (r of rows(); track r.name) {
          <tr class="hover:bg-surface2">
            <th scope="row" class="w-2/5 py-1.5 pe-3 text-start text-sm font-normal text-ink sm:w-1/3" [attr.lang]="r.lang" dir="auto">{{ r.name }}</th>
            <td class="py-1.5">
              <span class="flex items-center gap-2">
                <span class="block h-3 shrink-0 rounded-e bg-dot" [style.width]="'calc((100% - 5.5rem) * ' + r.value / most() + ')'" style="min-width: 2px"></span>
                <span class="text-sm tabular-nums text-text">{{ r.shown }}</span>
              </span>
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HowBarsComponent {
  /** The chart's name, for screen readers. */
  readonly label = input.required<string>();

  /** The rows, in the order shown. */
  readonly rows = input.required<readonly BarRow[]>();

  /** The largest value: its bar is the longest. */
  protected readonly most = computed(() => Math.max(1, ...this.rows().map((r) => r.value)));
}
