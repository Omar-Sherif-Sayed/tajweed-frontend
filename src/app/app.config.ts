import { provideHttpClient, withFetch } from '@angular/common/http';
import { ApplicationConfig, InjectionToken, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideTranslateLoader, provideTranslateService } from '@ngx-translate/core';
import { provideTanStackQuery, QueryClient } from '@tanstack/angular-query-experimental';
import { DEFAULT_LANGUAGE } from '@shared/constants/languages';
import { BundledTranslateLoader } from '@shared/service/translate-loader';
import { routes } from './app.routes';

/**
 * TanStack Query's store of answers, a new one for each running application. On the server every page is an application of
 * its own: one store for all of them would keep every answer until the server restarts, and its memory would only grow.
 */
const QUERY_CLIENT = new InjectionToken<QueryClient>('QUERY_CLIENT', {
  factory: () => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 2 } } }),
});

/**
 * The application's providers, for the browser and (merged in `app.config.server.ts`) the server: zoneless change
 * detection (Angular's default), the router with component input binding, hydration of the server-rendered page, the
 * HTTP client on `fetch` (its answers travel from the server to the browser with the page), TanStack Query, and the
 * translations of the 22 languages.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' })),
    provideClientHydration(withEventReplay()),
    provideHttpClient(withFetch()),
    provideTanStackQuery(QUERY_CLIENT),
    provideTranslateService({ loader: provideTranslateLoader(BundledTranslateLoader), fallbackLang: DEFAULT_LANGUAGE }),
  ],
};
