import { inject } from '@angular/core';
import { ADHKAR_BOOKS } from '@component/books/book-items';
import { DIRECTIONS } from '@shared/constants/directions';
import { SettingsService } from '@shared/service/settings.service';
import { Router, Routes } from '@angular/router';
import { FirstLaunchComponent } from '@component/onboarding/first-launch';
import { NotFoundComponent } from '@component/not-found/not-found';
import { MainLayoutComponent } from '@shared/layout/main-layout';
import { findSection } from '@shared/constants/sections';
import { firstLaunchResolver, languageMatch, languageResolver } from '@shared/routing/language';
import { numberMatch } from '@shared/routing/number-match';

/** Resolve both the short address and the old F19 link using the current preference. */
const preferredDesign = (): string => 'why/' + inject(SettingsService).preferences().direction;

/**
 * The routes. `/` is the first launch (the server sends a returning visitor straight to `/<lang>/` — `server.ts`);
 * every other page lives under its language, `/<lang>/…`, one of the 22 (the author, 2026-11-26). Pages are loaded
 * lazily.
 */
export const routes: Routes = [
  { path: '', pathMatch: 'full', component: FirstLaunchComponent, resolve: { lang: firstLaunchResolver } },
  {
    path: ':lang',
    canMatch: [languageMatch],
    resolve: { lang: languageResolver },
    component: MainLayoutComponent,
    children: [
      { path: '', pathMatch: 'full', loadComponent: () => import('@component/home/home').then((m) => m.HomeComponent) },
      { path: 'guide', loadComponent: () => import('@component/guide/guide').then((m) => m.GuideComponent) },
      { path: 'how', loadComponent: () => import('@component/how/how').then((m) => m.HowComponent) },
      { path: 'about', loadComponent: () => import('@component/about/about').then((m) => m.AboutComponent) },
      { path: 'quran', loadComponent: () => import('@component/quran/quran-index').then((m) => m.QuranIndexComponent) },
      { path: 'quran/page/:page', canMatch: [numberMatch(1, 604)], loadComponent: () => import('@component/quran/mushaf').then((m) => m.MushafComponent) },
      { path: 'quran/:surah', canMatch: [numberMatch(1, 114)], loadComponent: () => import('@component/quran/reader').then((m) => m.ReaderComponent) },
      { path: 'search', loadComponent: () => import('@component/search/search').then((m) => m.SearchComponent) },
      {
        path: 'recitation',
        loadComponent: () => import('@component/recitation/recitation').then((m) => m.RecitationComponent),
      },
      { path: 'radio', loadComponent: () => import('@component/radio/radio').then((m) => m.RadioComponent) },
      {
        path: 'hadith',
        loadComponent: () => import('@component/hadith/hadith-categories').then((m) => m.HadithCategoriesComponent),
      },
      {
        path: 'hadith/collections',
        loadComponent: () => import('@component/hadith/hadith-collections').then((m) => m.HadithCollectionsComponent),
      },
      {
        path: 'hadith/collections/:name',
        loadComponent: () => import('@component/hadith/hadith-collections').then((m) => m.HadithCollectionsComponent),
      },
      {
        path: 'hadith/collections/:name/:book',
        loadComponent: () => import('@component/hadith/hadith-collections').then((m) => m.HadithCollectionsComponent),
      },
      {
        path: 'hadith/:id',
        loadComponent: () => import('@component/hadith/hadith-detail').then((m) => m.HadithDetailComponent),
      },
      { path: 'sources', loadComponent: () => import('@component/sources/sources').then((m) => m.SourcesComponent) },
      { path: 'prayer', loadComponent: () => import('@component/prayer/prayer').then((m) => m.PrayerComponent) },
      { path: 'qibla', loadComponent: () => import('@component/qibla/qibla').then((m) => m.QiblaComponent) },
      { path: 'hijri', loadComponent: () => import('@component/hijri/hijri').then((m) => m.HijriComponent) },
      { path: 'hifz', loadComponent: () => import('@component/hifz/hifz').then((m) => m.HifzComponent) },
      { path: 'khatma', loadComponent: () => import('@component/khatma/khatma').then((m) => m.KhatmaComponent) },
      { path: 'notes', loadComponent: () => import('@component/notes/notes').then((m) => m.NotesComponent) },
      { path: 'tracker', loadComponent: () => import('@component/tracker/tracker').then((m) => m.TrackerComponent) },
      { path: 'kids', loadComponent: () => import('@component/kids/kids').then((m) => m.KidsComponent) },
      { path: 'zakat', loadComponent: () => import('@component/zakat/zakat').then((m) => m.ZakatComponent) },
      { path: 'topics', loadComponent: () => import('@component/topics/topics-index').then((m) => m.TopicsIndexComponent) },
      { path: 'topics/:topic', loadComponent: () => import('@component/topics/topic-detail').then((m) => m.TopicDetailComponent) },
      {
        path: 'topics/:topic/:station',
        loadComponent: () => import('@component/topics/topic-station').then((m) => m.TopicStationComponent),
      },
      { path: 'lives', loadComponent: () => import('@component/lives/lives-index').then((m) => m.LivesIndexComponent) },
      { path: 'lives/prophets', loadComponent: () => import('@component/lives/prophets-index').then((m) => m.ProphetsIndexComponent) },
      { path: 'lives/seerah', loadComponent: () => import('@component/lives/seerah-index').then((m) => m.SeerahIndexComponent) },
      { path: 'lives/caliphs', loadComponent: () => import('@component/lives/caliphs').then((m) => m.CaliphsComponent) },
      { path: 'lives/companions', loadComponent: () => import('@component/lives/companions-index').then((m) => m.CompanionsIndexComponent) },
      { path: 'lives/scholars', loadComponent: () => import('@component/lives/scholars-index').then((m) => m.ScholarsIndexComponent) },
      ...(['prophets', 'seerah', 'companions', 'scholars'] as const).map((part) => ({
        path: `lives/${part}/:code`,
        loadComponent: () => import('@component/lives/life-detail').then((m) => m.LifeDetailComponent),
        data: { part },
      })),
      { path: 'virtues', loadComponent: () => import('@component/virtues/virtues').then((m) => m.VirtuesComponent) },
      {
        path: 'virtues/:chapter',
        loadComponent: () => import('@component/books/book-chapter').then((m) => m.BookChapterComponent),
        data: { book: 'FADAIL_QURAN' },
      },
      { path: 'books', loadComponent: () => import('@component/books/books').then((m) => m.BooksComponent) },
      {
        path: 'books/:chapter',
        loadComponent: () => import('@component/books/book-chapter').then((m) => m.BookChapterComponent),
        data: { book: 'BATH_NUSHUR' },
      },
      { path: 'islamic-days', loadComponent: () => import('@component/islamic-days/islamic-days').then((m) => m.IslamicDaysComponent) },
      { path: 'adhkar', loadComponent: () => import('@component/adhkar/adhkar-index').then((m) => m.AdhkarIndexComponent) },
      {
        // A chapter of another book of adhkar, by its name in the address (`?list=nawawi`, `kalim`, `yawm`, `sunni`, `wabil`); without it, of «حصن المسلم».
        path: 'adhkar/:chapter',
        canMatch: [() => Object.hasOwn(ADHKAR_BOOKS, String(inject(Router).currentNavigation()?.extractedUrl.queryParams['list']))],
        loadComponent: () => import('@component/books/book-chapter').then((m) => m.BookChapterComponent),
        data: { book: 'ADHKAR_NAWAWI' },
      },
      {
        path: 'adhkar/:chapter',
        loadComponent: () => import('@component/adhkar/adhkar-chapter').then((m) => m.AdhkarChapterComponent),
      },
      {
        path: 'duas',
        loadComponent: () => import('@component/duas/dua-books').then((m) => m.DuaBooksComponent),
        data: { book: 'DUA_KITAB_SUNNAH' },
      },
      {
        path: 'duas/:chapter',
        loadComponent: () => import('@component/books/book-chapter').then((m) => m.BookChapterComponent),
        data: { book: 'DUA_KITAB_SUNNAH' },
      },
      {
        path: 'ruqyah',
        loadComponent: () => import('@component/duas/dua-books').then((m) => m.DuaBooksComponent),
        data: { book: 'RUQYAH_KITAB_SUNNAH' },
      },
      {
        path: 'ruqyah/:chapter',
        loadComponent: () => import('@component/books/book-chapter').then((m) => m.BookChapterComponent),
        data: { book: 'RUQYAH_KITAB_SUNNAH' },
      },
      {
        path: 'names',
        loadComponent: () => import('@component/names/names-books').then((m) => m.NamesBooksComponent),
      },
      {
        path: 'names/:chapter',
        loadComponent: () => import('@component/books/book-chapter').then((m) => m.BookChapterComponent),
        data: { book: 'ASMA_SHARH' },
      },
      { path: 'dictionary', loadComponent: () => import('@component/dictionary/dictionary').then((m) => m.DictionaryComponent) },
      {
        path: 'dictionary/:book/:number',
        loadComponent: () => import('@component/dictionary/dictionary-entry').then((m) => m.DictionaryEntryComponent),
      },
      { path: 'misbaha', loadComponent: () => import('@component/misbaha/misbaha').then((m) => m.MisbahaComponent) },
      { path: 'mosques', loadComponent: () => import('@component/mosques/mosques').then((m) => m.MosquesComponent) },
      { path: 'settings', loadComponent: () => import('@component/settings/settings').then((m) => m.SettingsComponent) },
      { path: 'sections', loadComponent: () => import('@component/sections/sections').then((m) => m.SectionsComponent) },
      { path: 'sections/f19', pathMatch: 'full', redirectTo: preferredDesign },
      { path: 'why', pathMatch: 'full', redirectTo: preferredDesign },
      {
        path: 'why/:direction',
        canMatch: [(_route, segments) => DIRECTIONS.some((d) => d.id === segments[1]?.path)],
        loadComponent: () => import('@component/why/why').then((m) => m.WhyComponent),
      },
      {
        path: 'sections/:id',
        canMatch: [(_route, segments) => !!findSection(segments[1]?.path)],
        loadComponent: () => import('@component/sections/section').then((m) => m.SectionComponent),
      },
      { path: 'privacy', loadComponent: () => import('@component/privacy/privacy').then((m) => m.PrivacyComponent) },
      { path: '**', component: NotFoundComponent },
    ],
  },
  { path: '**', component: NotFoundComponent, resolve: { lang: firstLaunchResolver } },
];
