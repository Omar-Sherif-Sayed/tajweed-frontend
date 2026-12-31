import { provideHttpClient, withFetch } from '@angular/common/http';
import { ApplicationConfig, inject, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideClientHydration, withEventReplay, withNoHttpTransferCache } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideTranslateLoader, provideTranslateService } from '@ngx-translate/core';
import { provideTanStackQuery } from '@tanstack/angular-query-experimental';
import { DEFAULT_LANGUAGE } from '@shared/constants/languages';
import { PageHead } from '@shared/service/page-head.service';
import { QUERY_CLIENT } from '@shared/service/query-client';
import { BundledTranslateLoader } from '@shared/service/translate-loader';
import { routes } from './app.routes';

/**
 * The application's providers, for the browser and (merged in `app.config.server.ts`) the server: zoneless change
 * detection (Angular's default), the router with component input binding, hydration of the server-rendered page, the
 * HTTP client on `fetch`, TanStack Query (its answers travel from the server to the browser with the page, once:
 * `query-client.ts`, so Angular's own copy of them is off), and the translations of the 22 languages.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'top', anchorScrolling: 'enabled' })),
    provideClientHydration(withEventReplay(), withNoHttpTransferCache()),
    provideHttpClient(withFetch()),
    provideTanStackQuery(QUERY_CLIENT),
    provideTranslateService({ loader: provideTranslateLoader(BundledTranslateLoader), fallbackLang: DEFAULT_LANGUAGE }),
    // It writes the head of every page from the first one on.
    provideAppInitializer(() => void inject(PageHead)),
  ],
};
