import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { DtoBookSource } from '@shared/schema/response/book';
import { noticeOf } from './book-items';

/** The printed book under its chapters: its title, author and edition, where it can be read, and what allows its text to be used. */
@Component({
  host: { class: 'block' },
  selector: 'tj-book-source',
  imports: [TranslatePipe],
  template: `<section>
    <h2 class="design-section">{{ 'book.book' | translate }}</h2>
    <p lang="ar" dir="rtl">«{{ source().title }}» — {{ source().author }}، {{ source().edition }}</p>
    <p class="mt-3"><a [href]="source().sourceUrl" rel="noopener" target="_blank" class="design-chip">{{ onSite() | translate }}</a></p>
    <p class="mt-4 text-sm text-muted">{{ notice() | translate }}</p>
  </section>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookSourceComponent {
  /** The book. */
  readonly source = input.required<DtoBookSource>();

  /** The text key of what allows it: a licence, or al-Qahtani's own notice. */
  protected readonly notice = computed(() => noticeOf(this.source().code));

  /** The text key of where it can be read. */
  protected readonly onSite = computed(() => (this.notice() === 'books.wikisource' ? 'books.onWikisource' : 'book.onShamela'));
}
