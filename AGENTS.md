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
- **A page says when an answer did not come** (2027-01-01): one that is empty without it shows `about.unreachable` in its place; one that stays useful without it puts
  `<tj-load-error [requests]="[surahs, juzs]" />` where the part is missing: the message with «try again», only while an answer is missing.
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
  works when storage is refused. What depends on it (or on the clock, the time zone, the location) is shown only after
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
- **The printed pages** (`component/quran/mushaf`, design 3 «two pages like an open mushaf»; the author, 2026-11-26):
  `/v1/pages/{p}` gives each page's 15 lines as word positions in the Tanzil text (`mushaf_line`, 1.7.0);
  `layoutPage` takes those words from the ayahs' text split at single spaces and joins them back with single spaces —
  the same characters — and draws a word with the pause marks after it attached, without the space Tanzil writes
  before a mark (`units`; the author, 2026-11-27: «خليها زي المصحف بالظبط» — copy and search keep the text as
  received). The look as printed (2026-11-27): our own ornament in design 3's colours (circles and arches, no cross),
  the juz and the surah in tabs, the surah band with «ترتيبها» / «آياتها» medallions, the quarter label in the outer
  margin and the page number in a cartouche. **Pages 1 and 2** (2026-12-28, design ج) project seven centred lines
  into `opening-page`. The spread defines their mirrored inline SVG once outside the hideable leaves. The upper
  panel holds the surah and order, the lower the count, with juz and folio in the margins. Use the direction's
  own tokens. Night marker and rosette mixes are local to this spread. QCF is 6.4cqw, 7cqw up to 640 px.
  Only a completed FontFace load may publish readiness, including on repeat requests for page 1 and names.
  **The letter shapes are the King Fahd
  Complex's** (2026-11-27): the backend's `qcf` gives each page's glyphs of the Quran Foundation's QCF V1 mushaf;
  `QcfFontsService` loads the page's font `qcf-p{page}`, the page-1 font for the basmala and `qcf-names` for the
  surah names (`surah059`) from `/qf-fonts/`, and a page is drawn in glyphs only once its font has loaded —
  otherwise in Amiri Quran with the same lines. The fonts are **never committed**: `node tools/fetch-qf-fonts.mjs`
  downloads them (606 files, 48 MB) into `public/qf-fonts/` (in `.gitignore`), on a developer's machine and at
  deploy — the Quran Foundation's terms: bundled with the site while our account is active, credited «Quran fonts
  provided by Quran Foundation» (beside the pages and in Sources), never offered on their own. The letters of a
  page have one size: when a line is wider than the page, the whole page is drawn a little smaller; each
  line is justified to the page's width (container units), and a line wider than the page is drawn smaller
  (`fitLines`). Two pages on a computer (odd on the right), one on a phone; the arrow keys turn the pages (left =
  forward). The list beside them scrolls inside the pages' height: a page keeps one size
  whatever the juz (2026-12-25). The index, its search and the juz list open this view; the surah view stays as «بالسورة».
- **The study tools** (2026-11-27; `StudyService`, the arithmetic in `shared/utils/study.ts` with its spec):
  memorisation (F30, `/hifz` — a range with repeat, its words hidden and shown by a tap, the ranges kept with the
  design's review schedule: today, after 1, 3 and 7 days), the khatma (F31, `/khatma` — the 604 pages shared over
  the chosen days, today's portion opens the printed pages), notes on ayahs (F32, written in the ayah's actions,
  listed at `/notes`), share an ayah as text (F33 — the text as received with its reference; as an image it waits
  for the font's permission), the prayer and fasting tracker (F37, `/tracker`), kids (F41, `/kids` — the short
  surahs of juz 30 in a complete muallim recitation, F4, and the 28 letters; their sounds wait for a named source),
  settings (`/settings` — language, appearance, the settings file F47: everything `LocalStore` keeps plus the
  language and appearance, saved and loaded by the visitor) and the privacy page (`/privacy`, generated from
  `tajweed-docs/docs/legal/privacy-policy.md` by `tools/sync-design.mjs`, Arabic or English). All on the device;
  no reminder of any kind.
- **Zakat** (F42, `/zakat`, 2026-11-27 — the author: both rulings, each under its body): money and savings
  only; the visitor types today's prices (nothing is fetched); Egypt's Dar al-Ifta (85 g of 21-carat gold) and the
  Saudi Permanent Committee / Council of Senior Scholars (the lower of 85 g pure gold and 595 g pure silver) side by
  side, the app never choosing — the measures in `shared/utils/zakat.ts` (with its spec), the bodies and their fatwas
  (linked, never copied — their sites reserve their rights) in `shared/constants/zakat-bodies.ts`; no inheritance
  calculator.
- **The hadith page** (F13, `/hadith`; the author, 2026-12-26): one page for both sources — a search in everything, «كتب الحديث» (the six books first,
  `hadith-books`), then «موسوعة الأحاديث» with its categories; the books, each book and each of its chapters (`/hadith/collections/…`) and an opened category
  have their own search. Every search is in the address (`?q=`, `show=topics`, `from=`), its results in `hadith-results`, the words found tinted by `utils/highlight.ts`
  (the text itself never changes). A hadith of a book is `hadith-card`: the text as received, its body as HTML (sunnah.com's markup, never edited), every
  grade with who gave it, its page on sunnah.com. An Arabic interface shows the Arabic text, any other every language received. **sunnah.com writes most
  grades beside the English text only** (al-Tirmidhi, al-Nasa'i, Ibn Majah, Ahmad): `hadith-grades.ts` shows them under the Arabic too — a hadith is never shown without its source's grade.
- **An explanation under every hadith** (F13, 2026-12-31): a hadith whose `explained` is not null has `tj-hadith-explanations` in its card, wherever the card is drawn: a closed button «الشرح», which asks the
  backend only when opened; each book apart, HadeethEnc's short one first, a long one with its first lines and `topics.readAll`. The two commentaries stand in the library too (`COMMENTARY_SHELF`), each opening its collection.
- **The books of hadith of their own editions** (F13, 2026-12-27): Malik's Muwatta and al-Darimi are collections like the others, whose `edition` is not null. `tj-hadith-card` draws their plain
  text with `tj-book-text` (`texts[].quran` given), sunnah.com's HTML as before; `tj-hadith-source` closes a book's pages with its edition and the licence line `names.openiti`, which the list and the
  search results also show when such a book is there. The introduction's address is `0`; a hadith may have no number; no grade is given, and the page says nothing in its place.
- **The reciter of the memorisation** (F30, 2026-12-26): `RecitationChoice.hifzId`, apart from the one chosen for listening and following it until chosen; only
  whole recitations in Hafs that can play from an ayah to an ayah.
- **The Names in several books** (F39, `/names?list=tirmidhi|ibnmajah|all`; 2026-12-26): `component/names/name-lists`, from the hadith itself, not numbered, with the hadith and its grades below.
  Since 2026-12-27 also `?list=zajjaj|khattabi` (`NAME_BOOKS` in `book-items.ts`): books that explain the Names, each in its own order and numbers; `/names/:chapter` and its links keep `list`. Only the
  books the backend has are offered. Their pages show the licence line `names.openiti` (required by CC BY-NC-SA), and a page number only where the text has one.
- **The index's search** writes `?q=` 300 ms after the typing rests: never while a page is being opened, and Enter writes it first — otherwise it cancelled the page (2026-12-27).
- **One search of the whole application** (F16, `/search?q=`, 2026-12-31): the header's link opens it. `search/search-places.ts` finds names (sections, subjects, Lives, reciters) and how many texts answer in the hadiths, the books and the dictionary, each
  opening its own search with the same words; under it the Quran's results. **A page with a list of names gets `tj-list-search`** above it, compared with `matchesSearch`; a page of a few fixed items does not.
- **Worship and the area around** (2026-11-29): the virtues (F29, `/virtues` — HadeethEnc's own virtue categories,
  `shared/utils/virtues.ts`; each hadith with HadeethEnc's Arabic grade, only sahih and hasan listed); the blessed days
  (F35, `/islamic-days` — the next date of each in the Umm al-Qura calendar with the visitor's adjustment, linked to
  HadeethEnc's categories, `shared/utils/islamic-days.ts`; the platform's relative-time wording); the misbaha (F24,
  `/misbaha` — 33 / 100 / open, a short vibration, rounds and the day's total on the device; it links to the adhkar
  for their words and counts); nearby mosques (F46, `/mosques` — the place of the prayer times, the four half-degree
  squares around it asked of `/v1/mosques`, the visitor's own first; distances and directions measured in the browser,
  `shared/utils/mosques.ts`; a list, no map tiles; «© OpenStreetMap contributors» and the ODbL). The surah index shows
  the meaning of each name in the interface language (`nameMeaning`). (A landscape band on the home page, 2026-11-29,
  was removed on 2026-12-01 — the author did not like it; a new design later.)
- **The adhkar — «حصن المسلم»** (F12, `/adhkar`, `/adhkar/:chapter?d=<number>`, 2026-12-08 — the author: both
  sources, the book's tashkeel): the book's parts as one searchable list (the preface, «فضل الذكر», the 132 chapters,
  each with its number of adhkar); a chapter shows its own text, then one dhikr at a time with its number in the book,
  its takhrij (the footnotes), the book's words for its count, its page on the author's site, its link on sunnah.com and,
  in an interface other than Arabic, sunnah.com's English when synced. The counter is a round button at the bottom
  start: it counts down the dhikr's count with a short vibration and opens the next dhikr by itself. A text from the API
  is drawn only by `tj-book-text` (`shared/component/business/book-text`), through `bookSegments`
  (`shared/utils/book-text.ts`): a mark `⟦page:marker⟧` becomes its footnote's number, the n-th ﴿ ﴾ the n-th Quran
  passage — **the ayahs from Tanzil in the Quran font, never the book's letters**. The virtues page (F29) adds a section
  «من «حصن المسلم»» — the book's 52 virtues, each linked to its dhikr. Both sources (the Sheikh's site and sunnah.com)
  are named on every adhkar page and on the Sources page.
- **The adhkar in more books** (F12, `/adhkar?list=nawawi|kalim|yawm|sunni|all`, `/adhkar/:chapter?list=nawawi|kalim|yawm|sunni`; 2026-12-28): al-Nawawi's «الأذكار», Ibn Taymiyyah's «الكلم الطيب» and al-Nasa'i's «عمل اليوم والليلة» (`yawm`: `nasai` is his book of virtues, and a name in the address stands for one book) and Ibn al-Sunni's of the same title (`sunni`: the author stands beside the title everywhere) and «الوابل الصيب» (`wabil`, Ibn al-Qayyim, unnumbered prose including the opening treatise), `ADHKAR_BOOKS` in `books/book-items.ts`. Its chapters
  stand under their parts (`chapterParts`, a `<details>` each, open while something is typed), with their page and no number: ours would not be the print's. Its pages are
  `book-chapter`'s: the route is chosen by `canMatch` on `list`; without it the chapter is of «حصن المسلم». What is typed filters the chapters, and 300 ms later searches the texts (`?q=`)
  in the book chosen or in all, with each book's number of results on its button. A book the backend does not have is not offered.
- **A book without tashkeel** has no tashkeel switch (`hasTashkeel`, the toolbar's `vocalised`): every book from OpenITI so far.
- **The ruqyah and the virtues in more books** (F38 `/ruqyah?list=tibb|all`, F29 `/virtues?list=hadeethenc|ibnkathir|nasai|tibyan|hisn`; 2026-12-27, al-Nawawi's «التبيان في آداب حملة القرآن» 2026-12-29): «الطب النبوي» of Ibn al-Qayyim (`RUQYAH_BOOKS`) stands
  on the ruqyah's page; Ibn Kathir's «فضائل القرآن» and al-Nasa'i's book of the same title and al-Nawawi's «التبيان» (`VIRTUE_BOOKS`) stand on the virtues page, whole, and open at `/virtues/:chapter`: name the author wherever the title is shown. «Only authentic» is said of HadeethEnc's part alone. Shared
  with the adhkar, in `component/books/`: `injectBookSearch` (`/v1/books/search`, `?q=`), `tj-book-options`, `tj-book-chapters`, `tj-book-found`, `tj-book-source`. A new book beside a section's first one
  is one line in `book-items.ts`, its section there and its code in `BookCode`. No line of ours beside a book's words. A search field stays **outside** the `@if` that waits for data: inside it, what is typed before the application starts is lost.
- **The duas and the ruqyah** (F23 `/duas?list=bayhaqi|tabarani|all`, F38 `/ruqyah`, each with `/:chapter`; 2026-12-26, al-Bayhaqi's «الدعوات الكبير» 2026-12-27, al-Tabarani's «الدعاء» 2026-12-29): one pair of pages, `component/duas/dua-books`
  and `book-chapter`, for both; the route's `data.book` says al-Qahtani's book, the section's first. Every text of «الدعوات الكبير», al-Tabarani's «الدعاء», «الكلم الطيب» and al-Nasa'i's two books and Ibn al-Sunni's has its card. Words that are said (`isSaid` in `book-items.ts`: they open with « or ﴿, or have a count) get a card with copy, share, print and,
  for an ayah, a button that plays it in the visitor's recitation and a link to the reader; points and paragraphs are plain text. The chapter of the duas has the filter
  «من القرآن / من السنة» (`?from=quran`) and a search. The texts are drawn by `tj-book-text`, and only as printed.
- **The Names of Allah** (F39 `/names`, `/names/:chapter`; 2026-12-26): `component/names/names-books` and `book-chapter`, with «شرح أسماء الله الحسنى في ضوء الكتاب والسنة» (`BOOK_SECTIONS` in
  `book-items.ts` gives each book its path and title). The 99 Names in the book's numbers with a search; a Name opens its entry; under them the rest of the book. An
  entry is an explanation, so it has no cards: under each paragraph are links to its ayahs in the reader. No drawing and no words of ours beside a Name.
- **The translation of the meanings** (2026-12-01): in the surah reader, a «translation of the meanings» button (kept on
  the device) shows each ayah's translation in the interface language under the Arabic text — never in its place —
  from `/v1/surahs/{n}/translations`, and under it the source. **Since 2026-12-18 two sources** (the author: a
  translation on both is shown from both, each with its source): QuranEnc and the Quran Foundation as **tabs side by
  side** (`tj-toggle-group`, neither placed first; the visitor's tab kept on the device as `translationSource`; no tabs
  when a language has one). The Quran Foundation's footnote marks are taken out (`translationText`); QuranEnc's `[4]`
  stay, and its footnotes are **folded behind a button** «Translator's footnotes (n)» per ayah (`footnoteCount`). The
  credit: QuranEnc's in their words — «Source: QuranEnc.com — {name} — version {v}» with its page and the translator;
  the Quran Foundation's — name, translator, the QuranEnc page that reviewed it. An ayah the source left empty (Korean
  20:5) says so, never filled from the other source. Arabic has no button; a language without a translation says so.
- **Design 7 home and sections (2026-12-24, ChatGPT)** — Run `python -I docs/design/prototypes/tools/build_round7.py --data-only`
  in the docs repository, then `node tools/sync-design.mjs` here. The generated `home-icons.ts` supplies the flat order.
  `home.ts` maps labels to features in `shared/constants/sections.ts`, which owns the nine groups, states and routes.
  Waiting items link to `/sections/f<n>`. F19 opens the selected direction. Only the main home painting has high priority.
  `MinuteClock` starts after hydration. `PrayerSchedule` shares local calendar days, method, school and countdown between
  the two pages. Keep the next prayer's own time after Isha. The four links move to the bottom at 720 px and below.
  Language choice stays in Settings and first launch.
- **Settings and F19 (2026-12-25, ChatGPT)** — The two screens that select a direction share
  `shared/component/business/appearance` and the plain, rounded variant of `tj-painting`. First launch saves on Start.
  Settings saves immediately and retains the version 1 file format. The first six launch previews load eagerly to
  keep the largest visible image out of lazy loading. A phone requests the 384 px previews.
  `/:lang/why` and `/:lang/sections/f19` open `/:lang/why/:direction`. Unknown ids return 404. Previewing does
  not change preferences. Only the lazy page imports the generated `shared/constants/design-reasons.json`.
  It contains coordinates and references. Fetch each ayah via `QuranService.getAyah` and display it verbatim with
  its source. Keep the reference on failure. The hadith references are book, number and optional subject only.
  Its tafsir link opens the reader with `?ayah=<n>&tafsir=1`, which shows the ayah's tafsirs at once.
- **Design 7 pages (task 10A, ChatGPT)** — Give the routed component the static host class `design-page`.
  The single width rule is in `main-layout.scss`. Home and the directory keep their narrower content.
  Reuse `design-title`, `design-section`, `design-grid`, `design-row` and the smaller pieces in
  `src/styles/_design-page.scss`. Keep the Material radio group for keyboard control. A narrow search field
  shows its translated hint above it. The printed mushaf stays outside this layout.
- **The surah reader's position (2026-12-25)** — save it with `untracked` inside an effect: an effect that reads the position it
  saves runs again at every scroll and pulls the page back to `?ayah=`.
- **Drop-down lists** (2026-12-01, the author: every list searchable): pages never use a native `<select>`; they use
  `tj-select` (`shared/component/general/select`) with `SelectOption`s — a button with the current choice that opens a
  list with a search box (↓ ↑ Enter Escape; `combobox` + `listbox` for screen readers), placed with `position: fixed`
  inside the screen. Labels may be text keys (`[translated]="true"`, with `params` and an untranslated `suffix`). The
  search of every list and of the reciters goes through `shared/utils/search-key.ts` (`matchesSearch`: tashkeel, alef
  forms, ى / ي, ة / ه and the digits' script ignored; every word typed, in any order). The reciters' page searches the
  sheikh, the mushaf and the riwayah (`shared/utils/reciter-search.ts`).
- **The reciters' list** (F3, the author 2026-12-28): the name and the number of recitations only, in the alphabetical order of the interface language (`sortReciters` in `shared/utils/reciter-list.ts`: a
  space counts for nothing); a press opens the recitations in a window (`tj-sheet`, `shared/component/general/sheet`: the browser's `<dialog>`), and the one chosen closes it and goes up to where it is played.
- **The reciter of an ayah** (F26, the author 2026-12-28): the ayah's sheet has the list of `ayahRecitations` — whole recitations in Hafs that play from an ayah to an ayah, as the memorisation's — and the one
  already chosen whatever it is, with its riwayah when it is not Hafs. It is the one choice of the recitation page (`RecitationChoice.id`); only the memorisation has its own. How far it goes is one of four
  (`extent`): the ayah alone (at first), a range whose two ends can be moved, the end of the surah, or the end of the mushaf and round again (the player's `endless`, not repeated).
  The tafsirs stand last in the sheet, so it scrolls to them when they arrive.
- **The juz list beside the pages** (2026-12-01): every surah read in the juz — a juz that begins inside a surah lists
  it first, from the juz's first page, with «من الآية …» (juz 13: Yusuf from 53).
- **The surah band's name** (2026-12-01): the surah-names font draws «سورة» from `surah` and the name from `007` — two
  ligatures; they are written as two isolated pieces in a `dir="rtl"` box (`.qpair`), never as `surah007`, which the
  browser lays out left to right («الأعراف سورة»).
- **End-to-end tests** (2026-12-01): `npm run e2e` — Playwright in the installed Chrome (`channel: 'chrome'`, no
  browser downloaded) against the running site (`E2E_BASE_URL`, default `http://localhost:4201`, with the backend):
  the home and «كل الأقسام», a printed page's 15 lines and its surah band, the juz list, search, a searchable list,
  the reciters' search, playback through a broken source (F11) and prayer times.
  **On GitHub with every push** (2026-12-26, the job `e2e` of `.github/workflows/ci.yml`): a new database, the backend's `main`, the site on 4201.
  The server's page has its content before the application has started, so the file's own `test` waits for the start after `page.goto`; give `goto` options to test the time before.
  A test that needs texts kept only in the author's database (dictionary, meanings, hadith, tafsir) carries `{ tag: '@content' }` and is left out there: run
  the whole suite on this computer before such a change.
- **The Arabic dictionary** (`component/dictionary`, F52; 2026-12-25): the address holds the state (`?q=`, `?letter=`), so going back brings the search
  back. The backend finds and says which characters to tint; `shared/utils/text-pieces.ts` cuts the text there (tested alone). Books are shown as they
  are, `lang="ar"`; on a phone the books are one row that scrolls sideways. An entry shows eight books, then «كل الكتب». A long entry is cut into
  paragraphs by `shared/utils/text-blocks.ts` (tested alone): a display only, copying gives the text as it is.
  **To and from the Quran** (2026-12-26, [plan](../tajweed-docs/docs/plan/ayah-word-dictionary-plan.md)): «معاني الكلمات» in an ayah's sheet links each word
  that has a root to its entry (`shared/utils/ayah-words.ts`, tested alone: the text is cut at its spaces and never changed); an entry shows «في القرآن». Both
  name the Quranic Arabic Corpus with its link and say that a root may be wrong: its terms and our rule, never left out.
- **The meanings of an ayah's words** (F34, 2026-12-26, [plan](../tajweed-docs/docs/plan/ayah-short-meaning-plan.md)): under those words in the same sheet, a book after
  a book as the backend orders them (`service/integration/meaning`), text as received; all open (the author, 2026-12-26), a book's name folds it; each with its source's link and version.
- **«أبواب العلم»** (F54, `/topics`, `/topics/:topic`, `/topics/:topic/:station`, 2026-12-29, [plan](../tajweed-docs/docs/plan/topics-plan.md)): `component/topics`. In a station the
  ayahs come first, in two lists never joined (quoted in the chapters; named by «التفسير الميسر»), then the chapters. The first hadith of a chapter is the book's own first; one graded weak by its source
  (`gradedWeak`) is behind a button. The stations opened are kept on the device (`TopicProgressService`). A new subject of the backend needs its name in `topics.name.<code>` (22 languages), and the first of its group needs `topics.group.<code>`. A path may be long (prayer has 48 stations): the strip above a station takes several rows. A linked subject's name must not break inside a word on a phone, in any of the 22 languages (`.branch` in `topic-detail.scss`).
  A scholar's row may mean some texts of a long chapter ([session](../tajweed-docs/docs/sessions/2026-12-30-topic-texts.md)): their first words stand under its title, and it opens the chapter with `?at=` and `?to=`; `book-chapter` goes to the first and marks them all with a line (`data-meant`). The same chapter may come several times, its map once.
- **«السير»** (F20, F55, F22, F21, F51, `/lives`, 2026-12-30, [plan](../tajweed-docs/docs/plan/lives-plan.md)): `component/lives`. The parts are `prophets`, `seerah`, `companions`, `scholars`; the caliphs
  (`/lives/caliphs`) are a group of the Companions. `life-detail` is the page of every life, its part from the route data: the ayahs, then the chapters of hadith, then the books. It shares `hadith-chapters`
  and `mushaf-bars` (`component/topics`) with the subjects: a change there changes both. The words after a name are in `honorific` (`life-texts.ts`): a new woman, or a Companion whose father was one, is added to its
  lists. A new group of the backend needs `lives.group.<code>` (21 languages; the Arabic name comes with it). The dates stand in the words of their books, two beside each other where they differ. The events opened are kept on the device (`LifeProgressService`).
  The scholars of the other sciences (2026-12-30, [session](../tajweed-docs/docs/sessions/2026-12-30-sciences-scholars.md)) are the same page; their chapters stand under «سيرته في كتب التراجم», and the fourteen books on the shelf `books.biographies`.
  Their own books stand on the shelf `books.sciences` ([session](../tajweed-docs/docs/sessions/2026-12-30-khwarizmi-idrisi.md)), `BULDAN_YAQUT` ([session](../tajweed-docs/docs/sessions/2026-12-30-buldan-yaqut.md)) and `TASHRIH_NAFIS` ([session](../tajweed-docs/docs/sessions/2026-12-31-tashrih-human-medicine.md)) among them. `JAMI_ULUM` stands on `books.explanations`, after the collections of hadith ([session](../tajweed-docs/docs/sessions/2026-12-31-jami-ulum-heart.md)). **Pictures of a book**: `books/book-figures.ts` — `figureOf` (a figure after a text, black ink, turned light at night) and `mapOf` (a map at the
  head of a chapter, in its colours, with the manuscript named under it; 31 maps); the files are in `public/figures/<book>/`. `tj-book-maps` ([session](../tajweed-docs/docs/sessions/2026-12-30-manazir-lands.md)) shows the maps of some chapters side by side: all on the book's page, and those of a station's parts in «أبواب العلم». ⚠ A text of the interface is written in `tools/extra-texts.json` and made with `sync-design.mjs`; one written in `src/i18n` alone is lost at the next run. **A hidden passage** ([session](../tajweed-docs/docs/sessions/2026-12-30-nuzhat-whole.md)): `bookSegments` sets «[غير ظاهر لتعارضه مع سياسات الموقع]» apart (`HIDDEN_PASSAGE`), and `tj-book-text` shows `text.hidden` in the visitor's language; a copied text keeps the Arabic line. A book from Wikisource is named in `WIKISOURCE` of `book-items.ts`.
- **The library** (F14, `/books`, `/books?list=…`, 2026-12-29, [session](../tajweed-docs/docs/sessions/2026-12-29-library.md)): `component/books`. Shelves by subject: the tafsirs (each opens in the reader at the ayah the visitor
  stopped at, `?tafsir=<id>`), the collections of hadith (`/hadith/collections`), and `SHELVES` in `books/library.ts`: every book of `BookCode`, by the years their authors died in. `/books?list=` shows a
  book's contents; its chapters keep the address of their own section (`BOOK_SECTIONS`). **A new book needs a line in `BookCode`, in `BOOK_SECTIONS`, in its section's list of `books/book-items.ts` and on a shelf**:
  `library.spec.ts` fails without the last. A search without a kind searches all these books; the shelves then keep those that answer. The books of `KNOWLEDGE_BOOKS` have no section but this one
  (`/books/:chapter?list=`), and a station of a subject ends with their chapters («من كتب العلماء»). Those on the Prophet ﷺ and the prophets (2026-12-30) stand on the shelf «السِّيَر» until F20 and F55 have their pages.
- **Where the visitor stopped in a book** (`BookPlaceService`, on the device only): `book-chapter` keeps the chapter and the text at the top of the screen (`data-item`), and opens at it with `?at=`; a collection of hadith keeps its book.
  The library offers the last three, a book's contents its own.
- **The home shows only what is ready** (the author, 2026-12-29): a tile whose section is `waiting` in `sections.ts` is not drawn, and returns by itself when the section is `ready`.
- **The user guide** (F53, `/guide`, 2026-12-26): every `ready` or `inside` section of `sections.ts` has a text `guide.f<n>` in the 22 languages: its first line says what
  it offers, each other line is a step. **A button is written by its key**, `[actions.share]`, never by its words: the page shows the interface's own name
  (`shared/utils/guide-text.ts`). Its spec fails when a working section has no guide or names a button that is gone: **a change to a feature changes its guide**.
  A section where something is pressed on one screen and the answer comes on another has a drawing beside its steps (`component/guide/guide-pictures.ts`): paths on a canvas
  of 120 by 88, no words, mirrored right to left, and no two lines that cross into a plus.
- **«How the application works»** (`/how`, 2026-12-26; from the guide and from About): the way of the content, of a recitation and of the prayer times in drawings (`how-flow.ts`), and the
  content in numbers and bars (`how-bars.ts`, a table as well). **The numbers are counted from the backend's lists when the page opens**, never typed. A change to how one of
  these works changes its texts, `how.*`.
- **The index's search** (`component/quran/index-search`; 2026-12-25): what names a surah, a page or a juz is read by `shared/utils/index-search.ts`
  (tested alone) while typing; the ayahs come from the backend once typing rests. The query is kept in `?q=`.
- **Going to an ayah** (`AyahFocusService`): the player bar's button and the index's results ask for it; the mushaf and the reader bring it in sight after
  the router's own scrolling. The player bar is in the first load: a control that brings Material's tooltip belongs in a `@defer` there.
- **The seek bar** (`component/business/seek-bar`): `seek-bar-shape.ts` is the geometry (tested alone), the component the pointer, the keys and the
  asking for the loudness. An SVG drawn left to right and mirrored in a right-to-left page. `PlayerService.stretch` is the part shown (the surah or the
  range), `seek(ms)` moves. Plain lines until the backend answers `READY`; never an invented wave.
- **Playback** (`shared/service/audio`): one `PlayerService` for recitations and radio — the rules of the client Since 2026-12-01 the rule of retrying is `SourceFailover` (with its own tests), the lock
  screen `media-session.ts`, the types `player-types.ts`; the mushaf's side list is `MushafJuzListComponent`.
  guide §5 and parent §8.3: sources in priority order (`FAILING` last, never dropped), the same source twice then the
  next, waits 1 s, 2 s, 4 s … capped at 30 s, without limit, at once on `online`; a surah file resumes at the last
  position, an ayah file at the ayah; ranges and repeats from the timings or the ayah files; endless crosses 114 → 1;
  Media Session; a recitation that is not Hafs is never followed on the text.
- **Prayer times** (`shared/service/prayer`): every method built from `prayer-methods.json` (not the library's presets);
  the default from the device's time zone, the Muslim World League otherwise — and the screen says so; the place is
  typed or read from the browser, kept on the device.
- **Material, themed by design 3** (2026-12-09, the author kept Material over PrimeNG 22's licence): `styles.scss`
  maps every `--mat-sys-*` role Material reads (surfaces, containers, primary, secondary, tertiary, inverse …) onto the
  tokens `--t-*`, so a wrapper follows the 29 directions, day and night, with nothing else to change. Pages use only the
  wrappers (rule 6).
- **Tashkeel and the text tools** (2026-12-09, the author — like HadeethEnc's hadith card): a religious text can be read
  without its tashkeel **only where every Quran passage in it is marked** — today the adhkar and the virtues of «حصن
  المسلم», the duas, the ruqyah and the Names of Allah (`SWITCHABLE` in `TextDisplayService`), and even there **a dhikr said in the Quran's own words keeps its
  tashkeel** (the author, 2026-12-09: «لو في شيء مش متأكد فيه تشكل أو لا سيبه بالتشكيل»): the backend's
  `quranWording` flag (four Quran words in a row outside ﴿ ﴾ — 62 of the 267 adhkar, e.g. «لا إله إلا أنت سبحانك إني
  كنت من الظالمين») makes `tj-book-text` keep every mark and say why (`text.keptQuran`); a missing flag (an older
  backend) counts as yes. The hadith (HadeethEnc, sunnah.com) and the tafsirs have the toolbar
  without the switch: checked on 2026-12-09, both hadith sources quote ayahs inside a hadith with no bracket (about 23
  HadeethEnc texts and 491 of sunnah.com with six or more words of the Quran in a row) and al-Tabari writes ayahs fully
  vocalised with no mark — they get the switch when the backend marks the Quran in them. `TextDisplayService` keeps on
  the device a general choice (Settings → «النصوص», **shown by default**) and one per section; choosing the general one
  clears the sections' own. `shared/utils/tashkeel.ts` is **a display layer only** (`TashkeelPipe`,
  `TashkeelHtmlPipe`): it hides U+064B – U+0652 and U+0670 (the shadda too — the author), never the hamza seats or a
  letter; it never touches the Quran — passages in ( ), { } or ﴿ ﴾, the Quran Foundation's `qpc-hafs` spans,
  `data-quran` elements and `tj-book-text`'s Tanzil passages keep every mark. It also removes sunnah.com's
  `[quran …]` markup tags, which were shown raw before. Each text has `tj-text-toolbar`
  (`shared/component/business/text-toolbar`): the switch, the size (`zoom`, 0.75 – 1.5, kept on the device), copy and
  share (**the text as received, with its source** — never the shown text without marks) and print (only that card:
  `data-print-card`).
- **Icons**: `<tj-icon name="globe" />` — design 3's SVGs, drawn in `currentColor`, decorative (`aria-hidden`).
- **Accessibility**: the templates pass angular-eslint's accessibility rules; dialogs have `role="dialog"`,
  `aria-modal`, a label and close on Escape; switches use `role="switch"` and `aria-checked`.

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

## Verified on 2026-11-26

**The printed pages (2026-11-26), with the backend's 1.7.x:** `ng test` 31 tests (with the page layout: words from
positions, the basmala from ayah 1, a pause mark kept with its word, ۞ only before an ayah's first word, the header's
hizb, the spread). In the browser: page 545 line by line as the author's photo and design 3 — 15 lines, al-Hashr's band
with «ترتيبها ٥٩» and «آياتها ٢٤», the basmala, page numbers; pages 545 – 546 side by side at 1440 px with the juz 28
list, one page at 800 px; pages 1 – 2 with seven lines between matching panels; page 264 with ۞ before 15:49; the arrow key to
pages 3 – 4; no line wider than its page (two drawn 0.96 and 0.995 em); an ayah's actions from the page.

**The ready features (`tajweed-docs/docs/plan/web-plan.md` §6), with the local backend:** `ng lint` 0 errors; `ng test`
26 tests (with the playback rules — source order, retry rounds and waits, three-digit addresses, 114 → 1, the ayah from
the timings — and the prayer rules: the method by time zone, the data file's values, Isha 90 min after Maghrib in Umm
al-Qura, the next prayer, the Qibla bearing); `ng build` 712 kB. In the browser: home with the Hijri date
(16 Jumada al-Akhirah 1448 on 2026-11-26) and the time; the index (114 surahs, 30 juz, one search); the reader opening at
2:255 with the page and juz marks; a marker tinting 103:1 and its number; a range 103:1 played and stopped at its end
(7.2 s); surah 103 played with the ayah highlighted from the timings; the source broken mid-play → «جارٍ إعادة الاتصال…»,
then resumed at 9.8 s on the same source; search «الصبر» (4 results, the words tinted) and `2:255`; the reciter picker
(37 recitations, the riwayah and «listening only» shown); 133 radio stations; prayer times for Makkah in Umm al-Qura with
the next prayer and the last third of the night; the Qibla; the Hijri month grid with the adjustment; Sources; 375 px
wide with no horizontal scroll. Not seen with data: tafsirs and hadiths — the local database has not synced them yet
(the Quran Foundation's credentials; HadeethEnc's daily sync).

**The scaffold:**

- `ng lint` 0 errors; `ng test` 14 tests (the 22 languages and their directions, `Accept-Language`, the cookie, the same
  keys in all 22 text files, the 28 directions named, the language search by own / Arabic / English name and code);
  `ng build` with SSR.
- In the browser with the local backend: `/` renders the first launch in the browser's language (English), the 28
  directions with their landscapes, Al-Fatihah from `/v1/surahs/1/ayahs` in Amiri Quran with its source; «Start» saves the
  cookie and opens `/en`; `/ar/about` right to left with the backend's app info and every content source; `/ur/`
  rendered on the server with `lang="ur" dir="rtl"`, Noto Nastaliq Urdu, its Urdu title, `font-ur.css` and the 22
  `hreflang` links; with the cookie `/` answers `302 → /en/`; `/xx/about` answers `404`.
