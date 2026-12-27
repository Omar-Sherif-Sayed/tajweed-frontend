import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { DtoDuaSource } from '@shared/schema/response/dua';
import { listOf } from './dua-items';

/** The printed book under its chapters: its title, author and edition, where it can be read, and what allows its text to be used. */
@Component({
  host: { class: 'block' },
  selector: 'tj-book-source',
  imports: [TranslatePipe],
  template: `<section>
    <h2 class="design-section">{{ 'dua.book' | translate }}</h2>
    <p lang="ar" dir="rtl">«{{ source().title }}» — {{ source().author }}، {{ source().edition }}</p>
    <p class="mt-3"><a [href]="source().sourceUrl" rel="noopener" target="_blank" class="design-chip">{{ 'dua.onShamela' | translate }}</a></p>
    <p class="mt-4 text-sm text-muted">{{ notice() | translate }}</p>
  </section>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookSourceComponent {
  /** The book. */
  readonly source = input.required<DtoDuaSource>();

  /** The text key of what allows it: the corpus of the books beside the first ones, or al-Qahtani's own notice. */
  protected readonly notice = computed(() => (listOf(this.source().code) ? 'names.openiti' : 'dua.notice'));
}
