import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { AdhkarService } from '@shared/service/integration/adhkar/adhkar.service';
import { SettingsService } from '@shared/service/settings.service';
import { localNumber } from '@shared/utils/quran-text';
import { matchesSearch } from '@shared/utils/search-key';
import { TextFieldComponent } from '@shared/component/general/text-field/text-field';

/**
 * The adhkar (F12, design 3 — like the Hisn al-Muslim application, the author's choice of 2026-11-20): every chapter
 * of «حصن المسلم», «فضل الذكر» first, searchable; the book's two sources — its author's official site and sunnah.com
 * (the author, 2026-12-07) — and its notice under the list.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-adhkar-index',
  imports: [TranslatePipe, RouterLink, TextFieldComponent],
  templateUrl: './adhkar-index.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdhkarIndexComponent {
  /** The adhkar. */
  private readonly adhkar = inject(AdhkarService);

  /** The interface language. */
  private readonly settings = inject(SettingsService);

  /** What the visitor typed. */
  protected readonly query = signal('');

  /** The book's parts. */
  protected readonly chapters = injectQuery(() => ({
    queryKey: ['adhkar-chapters'],
    queryFn: () => this.adhkar.getChapters(),
    staleTime: 24 * 60 * 60 * 1000,
  }));

  /** «فضل الذكر» and the 132 chapters, those matching the search (the preface is linked apart). */
  protected readonly shown = computed(() => {
    const q = this.query().trim();
    return (this.chapters.data()?.chapters ?? []).filter(
      (c) => c.number >= 0 && (!q || matchesSearch(c.title + ' ' + c.number, q)),
    );
  });

  /** The interface language's code. */
  protected readonly lang = computed(() => this.settings.preferences().lang);

  /**
   * A number in the interface language.
   *
   * @param n the number
   * @returns the number, formatted
   */
  protected num(n: number): string {
    return localNumber(n, this.lang());
  }
}
