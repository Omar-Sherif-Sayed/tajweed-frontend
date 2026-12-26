import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { GUIDE_PICTURES } from './guide-pictures';

/** A small drawing of a section of the guide: the screen where something is pressed, then what appears. It holds no word and is hidden from screen readers, because the steps beside it say the same. */
@Component({
  selector: 'tj-guide-picture',
  host: { class: 'block' },
  template: `
    @if (picture(); as frames) {
      <svg viewBox="0 0 288 90" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="w-full rtl:-scale-x-100">
        @for (f of frames; track $index) {
          <svg:g [attr.transform]="$index ? 'translate(167 1)' : 'translate(1 1)'">
            <svg:rect width="120" height="88" rx="10" class="fill-surface stroke-border" />
            <svg:path [attr.d]="f.soft" class="fill-dotsoft" />
            <svg:path [attr.d]="f.text" stroke-width="4" class="stroke-rule" />
            <svg:path [attr.d]="f.mark" stroke-width="5" class="stroke-dot" />
            <svg:path [attr.d]="f.line" stroke-width="1.8" class="stroke-ink" />
            <svg:path [attr.d]="f.solid" class="fill-dot" />
            @if (f.press; as at) {
              <svg:circle [attr.cx]="at[0]" [attr.cy]="at[1]" r="11" stroke-width="2" class="fill-surface stroke-primary" />
              <svg:circle [attr.cx]="at[0]" [attr.cy]="at[1]" r="5" class="fill-primary" />
            }
          </svg:g>
        }
        <svg:path d="M132 45H156M149 38L156 45L149 52" stroke-width="2" class="stroke-dot" />
      </svg>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GuidePictureComponent {
  /** The section's id, e.g. `f26`. */
  readonly section = input.required<string>();

  /** Its two screens, or nothing where words are enough. */
  protected readonly picture = computed(() => GUIDE_PICTURES[this.section()]);
}
