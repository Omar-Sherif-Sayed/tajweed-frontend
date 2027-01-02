# The sections of the web, one by one

How each section works, the decisions behind it, and what must not be broken in it. Moved here word for word from [`AGENTS.md`](../AGENTS.md) on 2027-01-01, so that every session reads the
general rules only; **a change to a section updates its entry here**.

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
- **What the visitor keeps is never lost without their word** (`RT-24`, the author, 2027-01-02, [session](../../tajweed-docs/docs/sessions/2027-01-02-kept-on-the-device.md)):
  - **The rules of each value** are in `shared/utils/kept.ts`: what a good one is, how two become one, how many things it holds. **A new key is written there first**; the type of `LocalStore` refuses any other.
  - **A list or record** (notes, marks, hifz, khatma, tracker, places, progress) goes through `LocalStore.list(key, empty)`: `value` follows the other tabs, and `update(now => …)` changes what the device
    holds at that moment. Never write a whole list from a copy in memory. A setting of one small value uses `read` and `write`: the last choice counts.
  - **A write the browser refuses** is told once a visit by `tj-not-kept` (in the layout), and what was done stays on the screen and in the saved file.
  - **The settings file** (F47, `settings-file.service.ts`, `settings/load-file.ts`): a file is read and shown first (its date, its counts beside those here). «Add» keeps all that is here, and both texts of a note
    that differs; «replace all» leaves only what the file holds. The old values are copied to `sessionStorage` first, all is written or nothing, and «undo» joins what was written since.
  - A note being written keeps the text it began from (`began`), so two tabs on one note keep both.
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
  A chapter's title of sunnah.com is HTML like its text (a link on the ayah it names): `hadith-card` draws it with `[innerHTML]` (2027-01-01), a book of its own edition as plain text.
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
  **It asks for names and numbers only** (2027-01-02, `RT-24`): `…/names` of the reciters, the lives and the subjects, and one text of each place for its total. A place that does not answer is named, with «try again»; the dictionary is asked only for Arabic letters.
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
  Settings saves immediately and retains the version 1 file format (how a file is loaded: «What the visitor keeps», below). The first six launch previews load eagerly to
  keep the largest visible image out of lazy loading. A phone requests the 384 px previews.
  `/:lang/why` and `/:lang/sections/f19` open `/:lang/why/:direction`. Unknown ids return 404. Previewing does
  not change preferences. Only the lazy page imports the generated `shared/constants/design-reasons.json`.
  It contains coordinates and references. Fetch each ayah via `QuranService.getAyah` and display it verbatim with
  its source. Keep the reference on failure. The hadith references are book, number and optional subject only.
  Its tafsir link opens the reader with `?ayah=<n>&tafsir=1`, which shows the ayah's tafsirs at once.
- **The surah reader's position (2026-12-25)** — save it with `untracked` inside an effect: an effect that reads the position it
  saves runs again at every scroll and pulls the page back to `?ayah=`.
- **The sheet of an ayah is a `tj-sheet`** (F26, 2027-01-01, [session](../../tajweed-docs/docs/sessions/2027-01-01-design-first-five.md)): on a computer it stands in the middle, as the reciters' window. The ✕ of every window is small and quiet (14 px in a button of 44; the author, 2027-01-02), and the title has the focus first. «Play» closes it
  through the sheet, so that the focus goes back to the ayah. In «Mountains» the recited ayah has a frame in the surah view and a line under it on the printed pages, where a frame would cross the next line's letters.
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
- **The Arabic dictionary** (`component/dictionary`, F52; 2026-12-25): the address holds the state (`?q=`, `?letter=`), so going back brings the search
  back. The backend finds and says which characters to tint; `shared/utils/text-pieces.ts` cuts the text there (tested alone). Books are shown as they
  are, `lang="ar"`; on a phone the books are one row that scrolls sideways. An entry shows eight books, then «كل الكتب». A long entry is cut into
  paragraphs by `shared/utils/text-blocks.ts` (tested alone): a display only, copying gives the text as it is.
  **To and from the Quran** (2026-12-26, [plan](../../tajweed-docs/docs/plan/ayah-word-dictionary-plan.md)): «معاني الكلمات» in an ayah's sheet links each word
  that has a root to its entry (`shared/utils/ayah-words.ts`, tested alone: the text is cut at its spaces and never changed); an entry shows «في القرآن». Both
  name the Quranic Arabic Corpus with its link and say that a root may be wrong: its terms and our rule, never left out.
- **The meanings of an ayah's words** (F34, 2026-12-26, [plan](../../tajweed-docs/docs/plan/ayah-short-meaning-plan.md)): under those words in the same sheet, a book after
  a book as the backend orders them (`service/integration/meaning`), text as received; all open (the author, 2026-12-26), a book's name folds it; each with its source's link and version.
- **«أبواب العلم»** (F54, `/topics`, `/topics/:topic`, `/topics/:topic/:station`, 2026-12-29, [plan](../../tajweed-docs/docs/plan/topics-plan.md)): `component/topics`. In a station the
  ayahs come first, in two lists never joined (quoted in the chapters; named by «التفسير الميسر»), then the chapters. The first hadith of a chapter is the book's own first; one graded weak by its source
  (`gradedWeak`) is behind a button. The stations opened are kept on the device (`TopicProgressService`). A new subject of the backend needs its name in `topics.name.<code>` (22 languages), and the first of its group needs `topics.group.<code>`. A path may be long (prayer has 48 stations): the strip above a station takes several rows. A linked subject's name must not break inside a word on a phone, in any of the 22 languages (`.branch` in `topic-detail.scss`).
  A scholar's row may mean some texts of a long chapter ([session](../../tajweed-docs/docs/sessions/2026-12-30-topic-texts.md)): their first words stand under its title, and it opens the chapter with `?at=` and `?to=`; `book-chapter` goes to the first and marks them all with a line (`data-meant`). The same chapter may come several times, its map once.
- **«السير»** (F20, F55, F22, F21, F51, `/lives`, 2026-12-30, [plan](../../tajweed-docs/docs/plan/lives-plan.md)): `component/lives`. The parts are `prophets`, `seerah`, `companions`, `scholars`; the caliphs
  (`/lives/caliphs`) are a group of the Companions. `life-detail` is the page of every life, its part from the route data: the ayahs, then the chapters of hadith, then the books. It shares `hadith-chapters`
  and `mushaf-bars` (`component/topics`) with the subjects: a change there changes both. The words after a name are in `honorific` (`life-texts.ts`): a new woman, or a Companion whose father was one, is added to its
  lists. A new group of the backend needs `lives.group.<code>` (21 languages; the Arabic name comes with it). The dates stand in the words of their books, two beside each other where they differ. The events opened are kept on the device (`LifeProgressService`).
  The scholars of the other sciences (2026-12-30, [session](../../tajweed-docs/docs/sessions/2026-12-30-sciences-scholars.md)) are the same page; their chapters stand under «سيرته في كتب التراجم», and the fourteen books on the shelf `books.biographies`.
  Their own books stand on the shelf `books.sciences` ([session](../../tajweed-docs/docs/sessions/2026-12-30-khwarizmi-idrisi.md)), `BULDAN_YAQUT` ([session](../../tajweed-docs/docs/sessions/2026-12-30-buldan-yaqut.md)) and `TASHRIH_NAFIS` ([session](../../tajweed-docs/docs/sessions/2026-12-31-tashrih-human-medicine.md)) among them. `JAMI_ULUM` stands on `books.explanations`, after the collections of hadith ([session](../../tajweed-docs/docs/sessions/2026-12-31-jami-ulum-heart.md)). **Pictures of a book**: `books/book-figures.ts` — `figureOf` (a figure after a text, black ink, turned light at night) and `mapOf` (a map at the
  head of a chapter, in its colours, with the manuscript named under it; 31 maps); the files are in `public/figures/<book>/`. `tj-book-maps` ([session](../../tajweed-docs/docs/sessions/2026-12-30-manazir-lands.md)) shows the maps of some chapters side by side: all on the book's page, and those of a station's parts in «أبواب العلم». ⚠ A text of the interface is written in `tools/extra-texts.json` and made with `sync-design.mjs`; one written in `src/i18n` alone is lost at the next run. **A hidden passage** ([session](../../tajweed-docs/docs/sessions/2026-12-30-nuzhat-whole.md)): `bookSegments` sets «[غير ظاهر لتعارضه مع سياسات الموقع]» apart (`HIDDEN_PASSAGE`), and `tj-book-text` shows `text.hidden` in the visitor's language; a copied text keeps the Arabic line. A book from Wikisource is named in `WIKISOURCE` of `book-items.ts`.
- **The library** (F14, `/books`, `/books?list=…`, 2026-12-29, [session](../../tajweed-docs/docs/sessions/2026-12-29-library.md)): `component/books`. Shelves by subject: the tafsirs (each opens in the reader at the ayah the visitor
  stopped at, `?tafsir=<id>`), the collections of hadith (`/hadith/collections`), and `SHELVES` in `books/library.ts`: every book of `BookCode`, by the years their authors died in. `/books?list=` shows a
  book's contents; its chapters keep the address of their own section (`BOOK_SECTIONS`). **A new book needs a line in `BookCode`, in `BOOK_SECTIONS`, in its section's list of `books/book-items.ts` and on a shelf**:
  `library.spec.ts` fails without the last. A search without a kind searches all these books; the shelves then keep those that answer. The books of `KNOWLEDGE_BOOKS` have no section but this one
  (`/books/:chapter?list=`), and a station of a subject ends with their chapters («من كتب العلماء»). Those on the Prophet ﷺ and the prophets (2026-12-30) stand on the shelf «السِّيَر» until F20 and F55 have their pages.
- **Where the visitor stopped in a book** (`BookPlaceService`, on the device only): `book-chapter` keeps the chapter and the text at the top of the screen (`data-item`), and opens at it with `?at=`; a collection of hadith keeps its book.
  The library offers the last three, a book's contents its own.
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
- **Playback** (`shared/service/audio`): one `PlayerService` for recitations and radio, by the rules of the client guide §5 and parent §8.3: sources in priority order
  (`FAILING` last, never dropped), the same source twice then the next, waits 1 s, 2 s, 4 s … capped at 30 s, without limit, at once on `online`; a surah file resumes at the last
  position, an ayah file at the ayah; ranges and repeats from the timings or the ayah files; endless crosses 114 → 1; Media Session; a recitation that is not Hafs is never followed
  on the text. The rule of retrying is `SourceFailover`, the lock screen `media-session.ts`, the types `player-types.ts`; the mushaf's side list is `MushafJuzListComponent`.
  **What was playing comes back by itself** (the author, 2027-01-01, [record](../../tajweed-docs/docs/sessions/2027-01-01-one-name-and-radio.md)): a browser says nothing when a live stream falls silent, and calls one that is cut «ended».
  So a failure is an error, a stream that ends, a surah file cut short, and 10 s without sound or data (`StallWatch`). What the visitor or the device paused is never started again.
- **Prayer times** (`shared/service/prayer`): every method built from `prayer-methods.json` (not the library's presets);
  the default from the device's time zone, the Muslim World League otherwise — and the screen says so; the place is
  typed or read from the browser, kept on the device. «The location is not available» is said only after it was asked for (2027-01-01).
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
