import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { DtoCredit } from '@shared/schema/response/credit';
import { DtoHadithCollection } from '@shared/schema/response/hadith';

/** Whose text a collection's page shows: sunnah.com's name, or the book's author, narrator, edition, copy and licence. */
@Component({
  selector: 'tj-hadith-source',
  imports: [TranslatePipe],
  template: `
    @if (collection().edition; as e) {
      <h2 class="design-section">{{ 'book.book' | translate }}</h2>
      <p lang="ar" dir="rtl">«{{ collection().titleAr }}» — {{ e.author }}@if (e.narrator) {، رواية {{ e.narrator }}}، {{ e.edition }}</p>
      <p class="mt-3"><a [href]="e.sourceUrl" rel="noopener" target="_blank" class="design-chip">{{ 'book.onShamela' | translate }}</a></p>
      <p class="mt-4 text-sm text-muted">{{ 'names.openiti' | translate }}</p>
    } @else {
      <p class="design-meta"><a [href]="credit().url" rel="noopener" class="underline">{{ credit().name }}</a></p>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HadithSourceComponent {
  /** The collection. */
  readonly collection = input.required<DtoHadithCollection>();

  /** sunnah.com's credit. */
  readonly credit = input.required<DtoCredit>();
}
