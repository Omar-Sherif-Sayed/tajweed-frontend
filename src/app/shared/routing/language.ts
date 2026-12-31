import { inject } from '@angular/core';
import { CanMatchFn, ResolveFn, Route, UrlSegment } from '@angular/router';
import { LANGUAGES, languageOf } from '@shared/constants/languages';
import { SettingsService } from '@shared/service/settings.service';

/**
 * Matches a path whose first segment is one of the 22 language codes (`/ar/…`, `/en/…`) — the language of the page is
 * in its URL (the author, 2026-11-26), so each language is rendered and indexed on its own.
 *
 * @param _route the route
 * @param segments the URL's segments
 * @returns whether the first segment is a language code
 */
export const languageMatch: CanMatchFn = (_route: Route, segments: UrlSegment[]) =>
  segments.length > 0 && LANGUAGES.some((l) => l.code === segments[0].path);

/**
 * Applies the URL's language and the visitor's appearance before the page renders (on the server too).
 *
 * @param route the matched route, holding `:lang`
 * @returns the language code
 */
export const languageResolver: ResolveFn<string> = async (route) => {
  const settings = inject(SettingsService);
  const code = languageOf(route.paramMap.get('lang'))!.code;
  const prefs = settings.preferences();
  settings.useAppearance(prefs.direction, prefs.night);
  await settings.useLanguage(code);
  return code;
};

/**
 * Applies the suggested (or saved) language and appearance on the first launch (`/`).
 *
 * @returns the language code
 */
export const firstLaunchResolver: ResolveFn<string> = async () => {
  const settings = inject(SettingsService);
  const prefs = settings.preferences();
  settings.useAppearance(prefs.direction, prefs.night);
  await settings.useLanguage(prefs.lang);
  return prefs.lang;
};
