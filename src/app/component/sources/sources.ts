import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { injectQuery } from '@tanstack/angular-query-experimental';
import { LoadErrorComponent } from '@shared/component/business/load-error/load-error';
import { ListSearchComponent } from '@shared/component/general/list-search/list-search';
import { CONTENT_SITES, WEB_FONTS, WEB_LIBRARIES } from '@shared/constants/web-credits';
import { LocalDigitsPipe } from '@shared/pipes/local-digits.pipe';
import { AppInfoService } from '@shared/service/integration/appinfo/appinfo.service';
import { SettingsService } from '@shared/service/settings.service';
import { matchesSearch } from '@shared/utils/search-key';

/**
 * Sources (F17): every content source the backend serves, with its licence, link, checksum and date
 * (`/v1/content-version`), the sites whose content the application shows (Hisn al-Muslim's official site and
 * sunnah.com among them), then the website's own fonts and software libraries with their licences. The audio
 * sources are credited on the player, HadeethEnc and the Quran Foundation on their screens.
 */
@Component({
  host: { class: 'design-page' },
  selector: 'tj-sources',
  imports: [LoadErrorComponent, ListSearchComponent, LocalDigitsPipe, TranslatePipe],
  templateUrl: './sources.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SourcesComponent {
  /** The backend's sources. */
  private readonly appInfo = inject(AppInfoService);

  /** The interface language. */
  protected readonly settings = inject(SettingsService);

  /** The content sources. */
  protected readonly content = injectQuery(() => ({
    queryKey: ['content-version', this.settings.preferences().lang],
    queryFn: () => this.appInfo.getContentVersion(),
  }));

  /** What is typed in the search box. */
  protected readonly query = signal('');

  /** The content sources whose name answers the search. */
  protected readonly shown = computed(() => (this.content.data()?.sources ?? []).filter((s) => matchesSearch(s.name, this.query())));

  /** The sites the content comes from. */
  protected readonly sites = computed(() => CONTENT_SITES.filter((s) => matchesSearch(`${s.name} ${s.use}`, this.query())));

  /** The website's fonts. */
  protected readonly fonts = computed(() => WEB_FONTS.filter((f) => matchesSearch(`${f.name} ${f.use}`, this.query())));

  /** The website's libraries. */
  protected readonly libraries = computed(() => WEB_LIBRARIES.filter((l) => matchesSearch(`${l.name} ${l.use}`, this.query())));
}
