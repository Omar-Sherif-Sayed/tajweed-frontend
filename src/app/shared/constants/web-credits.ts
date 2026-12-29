/** A font or a software library the website ships, with its licence (F17 — the client's own part of the sources). */
export interface WebCredit {
  /** Its name. */
  readonly name: string;
  /** What it is used for. */
  readonly use: string;
  /** Its licence. */
  readonly licence: string;
  /** Its home. */
  readonly url: string;
}

/**
 * The fonts the website ships (self-hosted, no third-party request) — each SIL Open Font License 1.1, its `OFL.txt`
 * read (tajweed-docs `AGENTS.md` §7.1). The uses are written in English, as the names are.
 */
export const WEB_FONTS: readonly WebCredit[] = [
  {
    name: 'QCF V1 — King Fahd Complex, Madinah mushaf 1405H (page fonts, surah names)',
    use: 'the printed pages — Quran fonts provided by Quran Foundation',
    licence: 'Quran Foundation font terms',
    url: 'https://quran.foundation/',
  },
  { name: 'Amiri Quran', use: 'Quran text', licence: 'SIL OFL 1.1', url: 'https://github.com/aliftype/amiri' },
  { name: 'Amiri', use: 'headings', licence: 'SIL OFL 1.1', url: 'https://github.com/aliftype/amiri' },
  { name: 'IBM Plex Sans Arabic', use: 'Arabic interface', licence: 'SIL OFL 1.1', url: 'https://github.com/IBM/plex' },
  { name: 'Inter', use: 'Latin and Cyrillic interface', licence: 'SIL OFL 1.1', url: 'https://github.com/rsms/inter' },
  { name: 'Noto Naskh Arabic', use: 'Pashto interface', licence: 'SIL OFL 1.1', url: 'https://github.com/notofonts/arabic' },
  { name: 'Noto Nastaliq Urdu', use: 'Urdu interface', licence: 'SIL OFL 1.1', url: 'https://github.com/notofonts/nastaliq' },
  { name: 'Vazirmatn', use: 'Persian interface', licence: 'SIL OFL 1.1', url: 'https://github.com/rastikerdar/vazirmatn' },
  { name: 'Noto Sans Devanagari', use: 'Hindi interface', licence: 'SIL OFL 1.1', url: 'https://github.com/notofonts/devanagari' },
  { name: 'Noto Sans Bengali', use: 'Bengali interface', licence: 'SIL OFL 1.1', url: 'https://github.com/notofonts/bengali' },
  { name: 'Noto Sans KR · JP · SC', use: 'Korean, Japanese, Chinese interface', licence: 'SIL OFL 1.1', url: 'https://github.com/notofonts/noto-cjk' },
];

/** The software libraries the website ships, each under the MIT licence. */
export const WEB_LIBRARIES: readonly WebCredit[] = [
  { name: 'Angular', use: 'application framework', licence: 'MIT', url: 'https://angular.dev' },
  { name: 'Angular Material', use: 'interface components', licence: 'MIT', url: 'https://material.angular.dev' },
  { name: 'Tailwind CSS', use: 'styles', licence: 'MIT', url: 'https://tailwindcss.com' },
  { name: 'TanStack Query', use: 'loading data', licence: 'MIT', url: 'https://tanstack.com/query' },
  { name: 'ngx-translate', use: 'interface languages', licence: 'MIT', url: 'https://github.com/ngx-translate/core' },
  { name: 'Adhan (Batoul Apps)', use: 'prayer times, calculated on your device', licence: 'MIT', url: 'https://github.com/batoulapps/adhan-js' },
  { name: 'Express', use: 'the web server', licence: 'MIT', url: 'https://expressjs.com' },
];

/**
 * The sites whose content the application shows, each with the terms it is shown under (F17). The Quran text and the
 * files the backend imports are listed above them from `/v1/content-version`; these are the content fetched from a
 * site's API or taken from its published book. Hisn al-Muslim names both of its sources (the author, 2026-12-07): the
 * Sheikh's official site and sunnah.com.
 */
export const CONTENT_SITES: readonly WebCredit[] = [
  {
    name: 'OpenITI corpus 2025.1.9 — تفسير أسماء الله الحسنى (الزجاج) · شأن الدعاء (الخطابي) · الأذكار (النووي) · الكلم الطيب (ابن تيمية) · عمل اليوم والليلة (النسائي) · عمل اليوم والليلة (ابن السني) · الوابل الصيب (ابن القيم) · الدعوات الكبير (البيهقي) · الدعاء (الطبراني) · الطب النبوي (ابن القيم) · فضائل القرآن (ابن كثير) · فضائل القرآن (النسائي) · التبيان في آداب حملة القرآن (النووي) · البعث والنشور (البيهقي) · التذكرة (القرطبي) · حادي الأرواح (ابن القيم) · التخويف من النار (ابن رجب) · أهوال القبور (ابن رجب) · الموطأ (مالك) · سنن الدارمي',
    use: 'the Names of Allah, the adhkar, the virtues, the books of knowledge and two books of hadith — the books’ text without the editors’ notes and grades',
    licence: 'CC BY-NC-SA 4.0',
    url: 'https://doi.org/10.5281/zenodo.17767721',
  },
  {
    name: 'Hisn al-Muslim — Sa\u2019id ibn Ali ibn Wahf al-Qahtani (official site)',
    use: 'adhkar and their virtues — the text and tashkeel of the book',
    licence: 'the author\u2019s printed notice: free to print and distribute, unchanged',
    url: 'https://binwahaf.com/ar/book/854/',
  },
  {
    name: 'الدعاء من الكتاب والسنة · العلاج بالرقى من الكتاب والسنة \u2014 Sa\u2019id ibn Ali ibn Wahf al-Qahtani',
    use: 'the duas and the ruqyah \u2014 the text of the printed editions, read on al-Maktaba al-Shamela',
    licence: 'the author\u2019s printed notice: free to print and distribute, unchanged',
    url: 'https://shamela.ws/book/30900',
  },
  {
    name: 'شرح أسماء الله الحسنى في ضوء الكتاب والسنة \u2014 Sa\u2019id ibn Ali ibn Wahf al-Qahtani',
    use: 'the Names of Allah \u2014 the text of the printed edition, read on al-Maktaba al-Shamela and compared with the author\u2019s official site',
    licence: 'the author\u2019s printed notice: free to print and distribute, unchanged',
    url: 'https://shamela.ws/book/96493',
  },
  {
    name: 'sunnah.com',
    use: 'the hadith collections; Hisn al-Muslim compared and linked',
    licence: 'sunnah.com API terms',
    url: 'https://sunnah.com/hisn',
  },
  {
    name: 'HadeethEnc.com',
    use: 'hadiths, their grades, explanations and translations',
    licence: 'written permission, 2026-11-22',
    url: 'https://hadeethenc.com',
  },
  {
    name: 'Quran Foundation',
    use: 'tafsirs, translations of the meanings, the mushaf page glyphs',
    licence: 'Quran Foundation developer terms',
    url: 'https://quran.foundation',
  },
  {
    name: 'خزانة المعاجم — khizanat-almaajim (samt-qa)',
    use: 'the files of the Arabic dictionary’s 53 classical books',
    licence: 'CC BY 4.0 (the collection); the books are in the public domain',
    url: 'https://github.com/samt-qa/khizanat-almaajim',
  },
  {
    name: 'Quranic Arabic Corpus 0.4 — Kais Dukes',
    use: 'the roots of the words of the Quran, from an ayah to the dictionary',
    licence: 'GNU GPL; used unchanged, named and linked as its terms ask',
    url: 'https://corpus.quran.com',
  },
  {
    name: 'QuranEnc.com — معاني الكلمات، من كتاب السراج في بيان غريب القرآن',
    use: 'the meanings of the difficult words under an ayah',
    licence: 'free to use, unchanged and free of charge, with the source and version named',
    url: 'https://quranenc.com/ar/browse/arabic_seraj',
  },
  { name: 'mp3quran.net', use: 'recitations, ayah timings, radio', licence: 'mp3quran.net terms', url: 'https://mp3quran.net' },
  { name: 'EveryAyah.com', use: 'recitations, ayah by ayah (streaming)', licence: 'credited; permission requested', url: 'https://everyayah.com' },
  { name: 'OpenStreetMap', use: 'nearby mosques', licence: 'ODbL 1.0', url: 'https://www.openstreetmap.org/copyright' },
];
