# AGENTS.md — tajweed-frontend

> **State (2026-12-25)** — Design 7 covers the web layout, home, directory, Settings, first launch
> and «Why this design?». All 29 directions use the WebP paintings, including in the reader's juz list.
> Task 10A brings the same layout to the Quran index and surah reader, the ayah sheet, search, recitation,
> radio, memorisation, khatma and notes. Task 10B adds prayer, Qibla, Hijri calendar, blessed days, tracker
> and mosques. Task 10C adds adhkar, misbaha, hadith, virtues, kids,
> Zakat, sources, about, privacy, a section not ready and the 404: every page is in Design 7. See the [web plan](../tajweed-docs/docs/plan/design-7-web-plan.md).
> The seek bar of a surah file (F3) is in the player bar: [plan](../tajweed-docs/docs/plan/seek-bar-plan.md).
> The Arabic dictionary (F52) is at `/dictionary`: [plan](../tajweed-docs/docs/plan/dictionary-plan.md).

## Read first

This repository is one of six. The product's scope, the binding rules (correct data only, no advertisements, no
login, 22 languages), the decisions and the task list live in the **parent `AGENTS.md`** of the documentation
repository:

- in the working folder: `../tajweed-docs/AGENTS.md` (the six repositories sit side by side in the working folder);
- on GitHub: <https://github.com/tajweedforall/tajweed-docs/blob/main/AGENTS.md>.

Read its §0 (state and next task), §1 (working agreement), §6 (data integrity), §8.9 (languages) and §10 (web
conventions). The plan this scaffold follows, with the author's answers: `docs/plan/web-plan.md` there. The API it calls:
`tajweed-backend/docs/api/client-guide.md`.

## Rules that apply to every change here

1. **Plan, ask, then code** (parent §1).
2. **TSDoc on everything** (the author's «comments everywhere», parent §1): every class, method, function, interface,
   property and exported constant has a comment saying what it is for. **The lint enforces it** (`eslint-plugin-jsdoc`,
   `jsdoc/require-jsdoc`); lint stays at 0 errors.
3. **No user-facing text in code**: every text is a key in `src/i18n/<code>.json` for all 22 languages (the test
   `src/i18n/i18n.spec.ts` fails otherwise). **Those files are GENERATED**: a new key goes into `tools/extra-texts.json`
   (22 values, parameters written `{n}`) and `node tools/sync-design.mjs` writes it — a key typed only into
   `src/i18n` is wiped by the next sync (it happened on 2026-12-09 and again on 2026-12-25, when the end-to-end tests found it). Religious content is never translated by us (parent §6.10).
4. **No third-party request**: no Google Fonts, no CDN, no analytics, no ads. Fonts and icons are self-hosted.
5. **The Quran text is shown exactly as the backend sends it** — never trimmed, joined, re-encoded or changed (§6.1);
   ayah numbers and highlights are display elements beside it.
6. **Pages never import Angular Material directly**: only our wrappers in `shared/component/general/` do — and
   **pages write no native control at all** (the author, 2026-12-11: «خلي كله في ال wrappers»): no `<button>`,
   `<input>`, `<textarea>`, `<select>` outside `shared/component/general/`; lint fails on one (`no-restricted-syntax`
   in `eslint.config.js`). Which wrapper: an action → `tj-button` (`filled` / `outlined` / `text`; `[selected]` for a
   button that switches); an icon or one letter → `tj-icon-button`; a card or row with content of its own (a station,
   a recitation, a colour direction, a language, the misbaha's ring) → `tj-choice` (the page gives its layout in
   `look`); a few short choices of which one is on → `tj-toggle-group`; a long list → `tj-select`; on / off →
   `tj-switch`; text, number, search or a note → `tj-text-field`; a file → `tj-file-button`. The design will be
   refined later in the wrappers alone (the author: «ممكن نرجع لحته التصميم دي بعدين»).
7. **Logical-direction utilities only** (`ms-*`, `pe-*`, `start-*`, `text-start` …), never `ml-*`, `mr-*`, `left-*`,
   `right-*`, `text-left`, `text-right` — the same page serves right-to-left and left-to-right languages.
8. **Commits** as Omar Sherif with his address, no AI co-author line; push at the end of a task.

## Versions (read on npm on 2026-11-26 — `P0-06`)

| Part | Version |
| --- | --- |
| Node | 22.23.5 (Angular 22.3 needs `^22.22.3 \|\| ^24.15.0 \|\| >=26`) |
| Angular (core, CLI, build, SSR, Material, CDK) | 22.3.0 |
| TypeScript | 6.0.3 (Angular 22.3's compiler accepts `>=6.0 <6.1`) |
| Tailwind CSS (`@tailwindcss/postcss`) | 4.3.x — added with `ng add tailwindcss` |
| TanStack Query (`@tanstack/angular-query-experimental`) | 5.107.2 |
| ngx-translate (`@ngx-translate/core`) | 18.1.0 |
| Vitest | 5.x (Angular's default runner) · jsdom |
| angular-eslint | 22.8.0 · eslint-plugin-jsdoc 65.5.5 |
| Express (the SSR server) | 5.x |
| Adhan (`adhan`, Batoul Apps, MIT) | 4.4.3 — prayer times and the Qibla, calculated in the browser (2026-11-26) |
| Fonts (`@fontsource/*`, SIL OFL 1.1) | 5.3.x: Noto Naskh Arabic (the Arabic interface), Amiri (headings, books, hadiths), Amiri Quran (the ayahs only), Inter, Noto Nastaliq Urdu, Noto Sans Devanagari / Bengali / KR / JP / SC, Vazirmatn |
| CI actions | checkout v7, setup-node v7 (7.1.0 read on its releases page 2026-11-26) |

## Structure

```
src/
  server.ts                    the Express server of SSR: static files, then `/` → `/<lang>/` for a returning visitor
                               (the cookie), then Angular renders the page
  index.html                   <html lang dir data-direction data-night>, filled per request; one line keeps the browser from sending a form itself
  tailwind.css                 Tailwind, its colours and fonts mapped onto design 3's tokens
  styles.scss                  Material's theme mapped onto the tokens; the Quran text and ayah number styles
  styles/_directions.scss      GENERATED: the 29 directions × day / night as CSS variables --t-<role>
  styles/fonts.css             the fonts of every page; styles/fonts/<code>.css: one script's fonts, loaded only with
                               its language (angular.json: bundleName font-<code>, inject false)
  i18n/<code>.json             GENERATED: the interface texts of the 22 languages
  environments/                apiUrl: production (a placeholder the Dockerfile replaces, API_URL) and development (http://localhost:8080)
  app/
    app.config.ts              zoneless, router, hydration, HttpClient on fetch, TanStack Query, ngx-translate
    app.config.server.ts       + server rendering;  app.routes.server.ts: every route rendered per request
    app.routes.ts              `/` first launch · `/:lang` (one of 22) → layout → '' home, quran, quran/page/:page (the
                               printed pages), quran/:surah (?ayah=),
                               search (?q=), recitation, radio, hadith (?category=), hadith/collections(/:name(/:book)), hadith/:id, prayer, qibla, hijri,
                               sources, about · 404
    component/<module>/        pages: onboarding/first-launch, home, quran (index, mushaf — the printed pages, reader —
                               by surah, ayah-actions), search,
                               recitation, radio, hadith (categories, collections, detail), prayer, qibla, hijri, sources, about,
                               not-found
    shared/
      component/general/       our wrappers: button, icon-button (+ tooltip), choice (a card button with Material's
                               ripple), toggle-group (button toggles), switch (slide toggle), text-field (form field and
                               input / textarea), file-button — Material; select (searchable list, opening upwards where the room is short); sheet (a window over the page); icon and logo-mark
                               (design 3's SVGs, GENERATED icons.ts, logo.ts); wrappers.spec.ts
      component/business/      book-text (a text of any book, as printed), load-error, language-picker (the searchable list of 22), player-bar (the one player, on every page),
                               place-form (the place for prayer times and the Qibla)
      layout/main-layout       brand, four links, Hijri clock, search, theme, settings and player bar
      routing/                 language.ts: languageMatch (the URL's language), the resolvers · number-match.ts: a surah, a page
      service/                 settings.service (language, appearance, cookie), preferences (the cookie),
                               translate-loader (the JSON files, bundled per language), integration/<area>/ (the API:
                               one per module of the backend, of the same name), local-store (the browser's storage),
                               reading.service (position, text size, markers), hijri.service (Umm al-Qura + adjustment),
                               audio/ (player.service — resilient playback; playback-plan — its pure rules; the chosen
                               recitation), prayer/ (prayer-calc — the Adhan library on the shared method data;
                               prayer-settings — place, method, Asr school)
      utils/quran-text.ts      surah names per language, the mushaf's digits, the basmala heading, «report a mistake»
      utils/mushaf-page.ts     lays out a printed page from /v1/pages/{p}: its lines from word positions, the ayah
                               numbers, ۞, the header's hizb, the two-page spread
      schema/response/         Dto* interfaces mirroring the backend
      constants/               languages (the 22, as data), directions (GENERATED), prayer-methods.json (GENERATED copy
                               of tajweed-docs/docs/data-sources/prayer-methods.json), web-credits (fonts, libraries, the content sites)
tools/sync-design.mjs          syncs the design manifest, texts, icons and images from ../tajweed-docs
tools/extra-texts.json         the interface texts the design does not have, in the 22 languages
public/paintings/              GENERATED watercolours, three widths per theme and direction
```

## Conventions — with the real code as the example

- **Each section's own rules are in [`docs/features.md`](docs/features.md): read its entry before you change a section** — the printed pages, the reader, the
  adhkar, the duas, the Names, the virtues, the library, the hadith, «أبواب العلم», «السير», the dictionary, the guide, playback, prayer times, tashkeel, settings.
- **The letters** (the author, 2026-12-31, «نسخ المطابع»): the interface in Noto Naskh Arabic, drawn at 112 % (`styles/fonts.css`); headings, and every Arabic text of a book, a
  hadith, a tafsir or a dictionary in Amiri: give its element the class `reading` (`reading-lg` for one dhikr alone, `reading-note` for first words and notes), which works on Arabic
  only. **The ayahs stay in Amiri Quran** (`font-quran`, `.quran-text`): a rule on `[lang=ar]` belongs in the base layer of `tailwind.css`, or it takes the ayahs' font away; a page test guards it.
- **Standalone components, `OnPush`, signals** (`input`, `output`, `signal`, `computed`, `viewChild`), built-in
  control flow, `inject()`; selector prefix `tj-`. Example: `shared/component/business/language-picker`.
- **The language is in the URL** (the author, 2026-11-26). `languageMatch` accepts only the 22 codes; `languageResolver`
  applies the language (translations, `lang`, `dir`, font, the script's font stylesheet) and the appearance
  before the page renders — on the server too.
- **The head of a page** (`shared/service/page-head.service.ts`, 2026-12-31, [record](../tajweed-docs/docs/sessions/2026-12-31-review-fixes.md)):
  its title, description, `canonical` and the 22 `hreflang` links, on the server as in the browser. A section's page needs
  nothing (`constants/page-sections.ts`); **a new detail page calls `describePage({ name, error })` in its constructor**, which
  also answers 404 when its content does not exist, and 503 when the backend does not answer.
- **The server** (`server.ts`, `src/server/`): `robots.txt`, `sitemap.xml`, how long a browser keeps a file, and the
  `Content-Security-Policy` of every page — of the built site only, not under `ng serve`. **A new outside address that the browser
  itself calls must be added in `server/security-policy.ts`**, or the browser refuses it. An inline
  script of ours belongs in `index.html`, from which the allowed ones are read.
- **The pages kept ready** (`src/server/page-store.ts`, `page-request.ts`, 2026-12-31, `RT-20`,
  [record](../tajweed-docs/docs/sessions/2026-12-31-ready-pages.md)): the built site draws a page once and gives it to every visitor for ten
  minutes at most, so **a page drawn on the server must be the same for all of them**: it may read the address, the language, the design
  and day or night, and nothing else of the visitor; what is theirs, or the time of day, is drawn in the browser (`afterNextRender`). A
  page with a question in its address (`?q=`) is drawn for each, except `?list=`. One with a failed answer, or one the backend marks
  `no-store`, is not kept (`PageReport`). The header `Age` says how old a page is; add `?now` to an address to see it drawn anew.
- **A page asks for what it shows, no more** (2027-01-01): what it asks is carried inside it. A section asks for its own books (`BookService.getBooks('DUA')`); only the library asks for
  all of them. ⚠ A book added to a section's list in `book-items.ts` must have that section's `kind` in the backend, or the section will not show it.
- **A page says when an answer did not come** (2027-01-01): every page puts `<tj-load-error [requests]="[surahs, juzs]" />` in the place of what is missing: the message with «try again», only while an
  answer is missing; for what the backend does not have (`isMissing`: 404, 400) «nothing was found», without the button; `message` gives a closer word than the general one (the mosques). In a chain of `@if` its condition is `isLoadingError()`, never `isError()`: an
  answer kept from before stays on the page when asking for it again fails.
- **A number format is made once**: `numberFormat` of `digits.ts`, never `toLocaleString` or `new Intl.NumberFormat` for the numbers of a list.
- **One functional cookie**, `tajweed_prefs` = `<lang>.<direction>.<0|1>` (`shared/service/preferences.ts`): written only
  in the browser, after the visitor chooses; read by the server to render in the visitor's language and colours.
  Nothing else is stored, nothing is sent anywhere but our own server; the privacy policy says so.
- **Server and browser**: anything that exists only in the browser (storage, audio, geolocation, the compass) is used
  only there (`isPlatformBrowser`); `REQUEST` gives the server the request's cookie and `Accept-Language`;
  `RESPONSE_INIT` sets the status (`PageHead`).
- **Data**: an `integration/<area>/<area>.service.ts` per backend area, through `ApiClient` (`Accept-Language`, the
  envelope's `data`); pages read it with `injectQuery` (TanStack Query). **The store of answers** is
  `shared/service/query-client.ts` (2026-12-27): on the server it holds the page until every answer is drawn in it (without
  that the last answer was missing: «جارٍ التحميل»), and the answers travel in the page into the browser's store, so the
  browser draws the same page, asks for nothing again and shows no «loading». Only what needs the visitor's clock, place or
  storage waits for the browser.
- **Forms**: `index.html` prevents the browser's own sending of every form, so a handler never calls
  `$event.preventDefault()`: Angular forbids it while it replays what the visitor sent before the application started, and
  the search would be lost.
- **Design**: run `node tools/sync-design.mjs` after the design changes in `tajweed-docs`; commit what it writes. Colours
  come only from the tokens (`var(--t-…)`, or Tailwind's `bg-surface`, `text-muted`, `border-border` …).
- **What stays on the device** (`LocalStore`, keys `tajweed.*`): the reading position, text size, ayah markers, the
  chosen recitation, the place, the prayer method and Asr school, the Hijri adjustment. Never sent anywhere; a page
  works when storage is refused. **A list the visitor makes is changed only through `LocalStore.list`, and a new key is written in `utils/kept.ts` first** ([rules](docs/features.md)).
  What depends on it (or on the clock, the time zone, the location) is shown only after
  hydration (`afterNextRender`), so the server's page and the browser's agree.
- **The Quran text** is drawn exactly as the backend sends it (parent `AGENTS.md` §6.1) in Amiri Quran: the basmala
  heading is the first ayah's own first four words (`splitBasmala`); search tints the matched words of the received text
  (a display layer); the playing ayah and the markers are backgrounds. The ayah-number markers have the mushaf's
  digits in every language; every other number has the interface language's own.
- **Digits (the author, 2026-12-25)** — «١٢٣» for every number of the Arabic interface. `shared/utils/digits.ts` is the one place: `localNumber` for a
  number, `intlLocale(lang)` for an `Intl.NumberFormat`, `localDistance` for metres and kilometres, the `localDigits` pipe for a label that holds digits.
  A `tj-text-field` of type number shows them, takes either keyboard and gives the page 0 – 9. Never applied to a text of a source.
- **Dates** — `shared/utils/dates.ts` writes every date, time and «in 45 days»; never `Intl.DateTimeFormat` in a page. Chrome has no names for Hausa, Pashto and Uzbek
  (a Hijri date came out Gregorian): those three take them from `constants/date-names.ts`, written by `node tools/date-names.mjs` from CLDR, never by
  hand. Pashto's civil dates are solar Hijri, as CLDR states and as in Persian.
- **A book without tashkeel** has no tashkeel switch (`hasTashkeel`, the toolbar's `vocalised`): every book from OpenITI so far.
- **Design 7 pages (task 10A, ChatGPT)** — Give the routed component the static host class `design-page`.
  The single width rule is in `main-layout.scss`. Home and the directory keep their narrower content.
  Reuse `design-title`, `design-section`, `design-grid`, `design-row` and the smaller pieces in
  `src/styles/_design-page.scss`. Keep the Material radio group for keyboard control. A narrow search field
  shows its translated hint above it. The printed mushaf stays outside this layout.
- **Drop-down lists** (2026-12-01, the author: every list searchable): pages never use a native `<select>`; they use
  `tj-select` (`shared/component/general/select`) with `SelectOption`s — a button with the current choice that opens a
  list with a search box (↓ ↑ Enter Escape; `combobox` + `listbox` for screen readers), placed with `position: fixed`
  inside the screen. Labels may be text keys (`[translated]="true"`, with `params` and an untranslated `suffix`). The
  search of every list and of the reciters goes through `shared/utils/search-key.ts` (`matchesSearch`: tashkeel, alef
  forms, ى / ي, ة / ه and the digits' script ignored; every word typed, in any order). The reciters' page searches the
  sheikh, the mushaf and the riwayah (`shared/utils/reciter-search.ts`).
- **End-to-end tests** (2026-12-01): `npm run e2e` — Playwright in the installed Chrome (`channel: 'chrome'`, no
  browser downloaded) against the running site (`E2E_BASE_URL`, default `http://localhost:4201`, with the backend):
  the home and «كل الأقسام», a printed page's 15 lines and its surah band, the juz list, search, a searchable list,
  the reciters' search, playback through a broken source (F11) and prayer times.
  **On GitHub with every push** (2026-12-26, the job `e2e` of `.github/workflows/ci.yml`): a new database, the backend's `main`, the site on 4201.
  The server's page has its content before the application has started, so the file's own `test` waits for the start after `page.goto`; give `goto` options to test the time before.
  A test that needs texts kept only in the author's database (dictionary, meanings, hadith, tafsir) carries `{ tag: '@content' }` and is left out there: run
  the whole suite on this computer before such a change.
- **The home shows only what is ready** (the author, 2026-12-29): a tile whose section is `waiting` in `sections.ts` is not drawn, and returns by itself when the section is `ready`.
- **Material, themed by design 3** (2026-12-09, the author kept Material over PrimeNG 22's licence): `styles.scss`
  maps every `--mat-sys-*` role Material reads (surfaces, containers, primary, secondary, tertiary, inverse …) onto the
  tokens `--t-*`, so a wrapper follows the 29 directions, day and night, with nothing else to change. Pages use only the
  wrappers (rule 6).
- **Icons**: `<tj-icon name="globe" />` — design 3's SVGs, drawn in `currentColor`, decorative (`aria-hidden`).
- **Accessibility**: the templates pass angular-eslint's accessibility rules; a window over the page is always `tj-sheet` (the browser's `<dialog>`: the keyboard stays inside, Escape closes it, the
  focus goes back), never a box of our own; switches use `role="switch"` and `aria-checked`. **axe** (`@axe-core/playwright`, the author, 2027-01-01) looks at 58 pages and the ayah's sheet with the
  end-to-end tests (`e2e/accessibility.e2e.ts`): **a new page is added to its list**. It finds about a third of what hinders: the keyboard and the look are still tried by hand.
- **Sizes follow the visitor** (2027-01-02): a letter or a box that holds letters is sized in `rem`, never `px`, and nothing is wider than a phone with letters twice as large (a test opens eight pages so). What is pressed is
  44 px high; a short link that stands alone has the class `tap` (the finger's room around it, the line as it was); a link inside a sentence stays. A list of `tj-select` is taller for a finger only (`pointer-coarse`).
- **Long words and Nastaliq** (2027-01-02): a word of the home's narrow columns is divided where `SOFT` of `tools/sync-design.mjs` says, never by chance; the hint of a search field is short enough for 295 px in every language.
  Urdu has line heights of its own in `_design-page.scss`, and its time is set apart (`dates.ts`). A title with its tashkeel takes the class `marked` (`isMarked`).
- **A found word has the class `found`, the recited ayah `data-playing`** (2027-01-01): «Mountains» marks both by a line (`_design-page.scss`), because its tints are the page's own colour. Never a tint alone for
  something the visitor must see.

## Build, test, run

```bash
npm ci
npx ng lint                 # 0 errors, TSDoc everywhere
npx ng test --watch=false   # Vitest
npx ng build                # production build with SSR → dist/tajweed-frontend/{browser,server}
npm start                   # ng serve on http://localhost:4200, rendered on the server; the backend on :8080
node dist/tajweed-frontend/server/server.mjs   # the built server (PORT, default 4000)
```

The backend must allow the web's origin (`CORS_ORIGINS` there). The workspace's `.claude/launch.json` starts both for
the agent's previews (`backend`, `web`).

Size budget (`angular.json`): the first load is about 808 kB raw — 192 kB over the network — mostly Angular, Material,
TanStack Query and ngx-translate; the warning stands at 850 kB so a real increase is noticed (raised from 750 kB on
2026-12-11, when every control moved onto Material: + 11 kB over the network; the language list, with its search
field, is loaded with `@defer` when first opened). The fonts of
Chinese, Japanese and Korean (about 200 kB of CSS each) load only with their language.
