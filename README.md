# Tajweed — web application · تجويد — تطبيق الويب

Part of **Tajweed - The Noble Quran and Its Sciences** (تجويد - القرآن الكريم وعلومه): a free Islamic application for the
Quran, its recitation and its sciences — web, Android and iPhone, in 22 languages. No advertisements, no registration,
no login, no tracking.

> **State (2026-12-25)** — Design 7 in 22 languages. The home pairs a day or night painting with the reading position.
> Choose a location on the prayer page to see the local timetable and countdown. The header shows the Hijri date and
> time. Four links move to the bottom on small screens. Change your language in Settings or on first launch.
> Settings and first launch show 29 watercolours by day and night. Open **Why this design?** from Settings or
> the home to explore the colours on a painting, read the cited ayahs and open them in the reader. Previewing
> another painting leaves your chosen colours in place.
> The Quran index, surah reader, ayah options, search, recitation, radio, memorisation, khatma and notes
> share the same headings and rows. On narrow screens the search hint moves above its field.
> Prayer, Qibla and nearby mosques share one place form. The Hijri calendar highlights today and the
> blessed days link to their hadith categories. On phones, each tracker day has its own six labelled choices.
> Adhkar, the misbaha, hadith, virtues, kids, Zakat, the sources, about and privacy share the look too.
> While a surah plays, a seek bar shows the recording's loudness cut by the ayahs; a press or a drag goes to an ayah,
> and a button opens the page of the ayah being recited. The index searches surahs, ayahs, words, pages and juz.
> The Arabic dictionary searches 52 classical books by root, word or sentence, and opens the same root in each of them.
> A word of an ayah opens its root in the dictionary, and an entry shows the ayahs that have its root.
> Under an ayah's words, the meanings of the difficult ones, from two named books. `/guide` explains every section and how to use it, in the 22 languages.
> The Quran includes the index and **the printed pages — two pages like an open mushaf, the 1405H lines, a pair of illuminated opening pages in the chosen colours, framed and ornamented as printed, in the King Fahd Complex's letter shapes (QCF V1, Quran fonts provided by Quran Foundation)** — and the reader by surah, ayah markers, the actions on an ayah or a range, its tafsirs; Quran search;
> recitation with the reciter picker and uninterrupted playback (one surah, a range with repeat, or to the end and
> again from Al-Fatihah); Quran radio; hadith (HadeethEnc, and the collections from sunnah.com, Malik's Muwatta and al-Darimi); prayer times, the last third of the night, the Qibla and the
> Hijri calendar, calculated on your device; memorisation, the khatma, notes, sharing an ayah, the prayer and fasting
> tracker, kids, the Zakat calculator (Egypt's and Saudi Arabia's rulings side by side), the virtues, the blessed days,
> the adhkar of «حصن المسلم» with a counter and of al-Nawawi's «الأذكار», Ibn Taymiyyah's «الكلم الطيب», «عمل اليوم والليلة» of al-Nasa'i and of Ibn al-Sunni, and Ibn al-Qayyim’s «الوابل الصيب», searched in one book or all, the duas (with al-Bayhaqi's «الدعوات الكبير» and al-Tabarani's «الدعاء»), the ruqyah (with Ibn al-Qayyim's «الطب النبوي»), al-Nasa'i's and Ibn Kathir's «فضائل القرآن» and al-Nawawi's «التبيان في آداب حملة القرآن» among the virtues, «أبواب العلم» (a subject's ayahs, their tafsir and its chapters in the books of hadith and of the scholars, on one path: the Day of Judgement, Paradise and the Fire), «السير» (the prophets, the biography of the Prophet ﷺ, the Rightly Guided Caliphs, the Companions and the scholars, each from the ayahs, the books of hadith and the scholars’ books), the library: every book held, on shelves by subject, searched together and continued where you stopped, with five books of the scholars on death and the hereafter and three on the Prophet ﷺ and the prophets, al-Khwarizmi's algebra with its figures and al-Idrisi's geography with 31 maps of its manuscripts, the 99 Names of Allah with their explanation, by the same author and in two older books, the misbaha, nearby mosques (OpenStreetMap), the translation of the meanings in 20 languages from QuranEnc and the Quran Foundation, side by side, each with its source, the adhkar and virtues readable without their tashkeel, every text with size, copy, share and print,
> settings with the settings file — all kept on your device; Sources; About; the privacy policy. Next: the
> sections that wait for their sources' permissions.

## What it is built with

Angular 22 with server-side rendering · Angular Material · Tailwind CSS · TanStack Query · ngx-translate ·
self-hosted fonts (SIL Open Font Licence). Every page lives under its language: `/ar/…`, `/en/…`, `/ur/…` and the
others; Arabic, Urdu, Persian and Pashto are shown right to left.

## Run it on your computer

1. Install Node 22 (22.22.3 or later).
2. Start the backend (`tajweed-backend`, `./gradlew bootRun` — it listens on port 8080).
3. In this folder:

   ```bash
   npm ci
   node tools/fetch-qf-fonts.mjs   # the King Fahd page fonts (48 MB, never committed)
   npm start
   ```

4. Open <http://localhost:4200>.

| Command | What it does |
| --- | --- |
| `npx ng lint` | checks the code (0 errors; a comment on everything) |
| `npx ng test --watch=false` | runs the unit tests |
| `npx ng build` | builds the production version with its server (`dist/`) |
| `docker build --build-arg API_URL=https://api.example.org -t tajweed-frontend .` | builds the production image; the whole server is in [`docs/deployment`](https://github.com/Omar-Sherif-Sayed/tajweed-docs/tree/main/docs/deployment) of `tajweed-docs` |
| `node tools/sync-design.mjs` | copies the design's texts, colours, icons, design references and responsive paintings from `../tajweed-docs` |

## The plan and the rules

The whole product — scope, rules, decisions, content sources, and the task list with its status — is documented in
the documentation repository: <https://github.com/Omar-Sherif-Sayed/tajweed-docs>. Start with its `AGENTS.md`. For
this codebase: [`AGENTS.md`](AGENTS.md).

| Repository | Content |
| --- | --- |
| [`tajweed-docs`](https://github.com/Omar-Sherif-Sayed/tajweed-docs) | Plan, rules, sources, designs, records |
| [`tajweed-backend`](https://github.com/Omar-Sherif-Sayed/tajweed-backend) | REST API |
| [`tajweed-frontend`](https://github.com/Omar-Sherif-Sayed/tajweed-frontend) | Web application |
| [`tajweed-android`](https://github.com/Omar-Sherif-Sayed/tajweed-android) | Android application |
| [`tajweed-ios`](https://github.com/Omar-Sherif-Sayed/tajweed-ios) | iPhone application |

## Licence

The code is under the MIT licence ([`LICENSE`](LICENSE)). **The content the application shows** — the Quran text,
audio recordings, tafsir, hadith, books — **is not covered by it**: it belongs to its sources and keeps their
licences, which are listed in the documentation repository. The fonts keep their SIL Open Font Licence; the design's
paintings and icons come from the documentation repository (CC BY 4.0).

Author: **Omar Sherif — عمر شريف** · <https://www.linkedin.com/in/omarsherif21/>
