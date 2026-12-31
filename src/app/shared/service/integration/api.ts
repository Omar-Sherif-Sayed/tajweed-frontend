import { HttpClient, HttpHeaders } from '@angular/common/http';
import { inject, Injectable, REQUEST, REQUEST_CONTEXT } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '@environment/environment';
import { BaseResponse } from '@shared/schema/response/general';
import { PageReport } from '@shared/service/page-report';
import { SettingsService } from '@shared/service/settings.service';

/**
 * Calls the backend (`tajweed-backend/docs/api/client-guide.md`): `GET` only, `Accept-Language` from the visitor's
 * language, the envelope's `data` returned. During SSR the answers travel to the browser with the page
 * (`query-client.ts`), so the browser does not ask again.
 *
 * On the server the visitor's address, as the reverse proxy gave it, is passed on, so that the backend's limit counts each
 * visitor and not the web server for all of them. It is kept nowhere.
 */
@Injectable({ providedIn: 'root' })
export class ApiClient {
  /** Angular's HTTP client. */
  private readonly http = inject(HttpClient);

  /** The visitor's language. */
  private readonly settings = inject(SettingsService);

  /** The visitor's address behind the reverse proxy; only on the server (`NG_TRUST_PROXY_HEADERS`). */
  private readonly visitor = inject(REQUEST, { optional: true })?.headers.get('x-forwarded-for');

  /** What the server is told about the page; only there. */
  private readonly report = inject(REQUEST_CONTEXT, { optional: true }) as PageReport | null;

  /**
   * One `GET`.
   *
   * @param path the path under the backend's address, e.g. `/v1/app-info`
   * @param cache how the browser's own copy is used; `no-cache` asks the backend whether it changed, however long the copy was allowed to stay
   * @typeParam T the type of `data`
   * @returns the answer's `data`
   */
  get<T>(path: string, cache: RequestCache = 'default'): Promise<T> {
    let headers = new HttpHeaders({ 'Accept-Language': this.settings.preferences().lang });
    if (this.visitor) {
      headers = headers.set('X-Forwarded-For', this.visitor);
    }
    return firstValueFrom(this.http.get<BaseResponse<T>>(environment.apiUrl + path, { headers, cache, observe: 'response' })).then((r) => {
      if (this.report && r.headers.get('Cache-Control')?.includes('no-store')) {
        this.report.incomplete = true;
      }
      return r.body!.data;
    });
  }
}
