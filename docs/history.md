# What was verified, and when

The records of the first checks of the web, moved from [`AGENTS.md`](../AGENTS.md) on 2027-01-01. Since 2026-12 each task has its record in the documentation repository (`docs/sessions/`).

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
