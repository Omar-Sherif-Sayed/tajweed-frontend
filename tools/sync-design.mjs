// Copies what the web needs from the design of the documentation repository (design 7 — `tajweed-docs`), so that the
// design stays the one source (AGENTS.md §13 of tajweed-docs). Run it after the design changes:
//
//   node tools/sync-design.mjs
//
// It writes (and the outputs are committed):
//   src/i18n/<code>.json                      the interface texts of the 22 languages: the design's own texts, plus
//                                              tools/extra-texts.json for the texts the design does not have
//   src/app/shared/constants/directions.ts    the 29 colour directions: id, names, the swatches of the picker
//   src/styles/_directions.scss               every direction's colours, day and night, as CSS variables
//   src/app/shared/component/general/icon/icons.ts   the design's icons, drawn with `currentColor`
//   public/landscapes/*.svg, public/logo.svg  the landscapes and the logo
//   src/app/shared/constants/prayer-methods.json   each country's prayer-time method (docs/data-sources, P2-D1)
//
// Nothing religious is generated here: the texts are interface texts; ayahs always come from the backend's API.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const docs = join(root, '..', 'tajweed-docs', 'docs', 'design');
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));

// ---------------------------------------------------------------------------------------------------------------
// 1. The languages and their texts
// ---------------------------------------------------------------------------------------------------------------
const CODES = ['ar', 'en', 'ru', 'es', 'de', 'it', 'fr', 'ur', 'hi', 'ko', 'id',
  'ja', 'zh', 'tr', 'bn', 'fa', 'ms', 'sw', 'ha', 'pt', 'ps', 'uz'];

/** our key → [design folder, design id] */
const FROM_DESIGN = {
  'app.name': ['round2', 'm36'],
  'app.tagline': ['round2', 'm24'],
  'firstLaunch.language': ['round2', 'm25'],
  'firstLaunch.chooseLanguage': ['round2', 'm35'],
  'firstLaunch.nLanguages': ['round2', 'n_languages'],
  'firstLaunch.deviceLanguage': ['round2', 'device_language'],
  'firstLaunch.allLanguages': ['round2', 'all_languages'],
  'firstLaunch.searchLanguages': ['round2', 'search_languages'],
  'firstLaunch.rightToLeft': ['round2', 'right_to_left'],
  'firstLaunch.noLanguage': ['round2', 'no_language'],
  'firstLaunch.colours': ['round2', 'm26'],
  'firstLaunch.day': ['round2', 'm28'],
  'firstLaunch.night': ['round2', 'm29'],
  'firstLaunch.example': ['round2', 'm30'],
  'firstLaunch.start': ['round2', 'm33'],
  'firstLaunch.later': ['round2', 'm34'],
  'firstLaunch.draft': ['round2', 'draft'],
  'home.quran': ['round2', 'm44'],
  'home.recitation': ['round2', 'm45'],
  'home.prayerTimes': ['round2', 'm46'],
  // The sections built on 2026-11-26 (tajweed-docs/docs/plan/web-plan.md §6) — the design's own texts, reused.
  'nav.quran': ['round2', 'm44'],
  'nav.search': ['design3-screens', 't_f16'],
  'nav.recitation': ['round2', 'm45'],
  'nav.radio': ['extras', 'ex_radio'],
  'nav.hadith': ['round2', 'm50'],
  'nav.prayer': ['round2', 'm46'],
  'nav.qibla': ['round2', 'm47'],
  'nav.hijri': ['extras', 'ex_hijri'],
  'nav.sources': ['round2', 'm65'],
  'nav.tafsir': ['round2', 'm49'],
  'home.continue': ['round2', 'm41'],
  'home.resume': ['round2', 'm43'],
  'home.hijriDate': ['extras', 'ex_hijri_s'],
  'home.localTime': ['extras', 'ex_local_time'],
  'quran.index': ['round2', 'm68'],
  'quran.indexSub': ['round2', 'm69'],
  'quran.surahs': ['round2', 'm70'],
  'quran.juzs': ['round2', 'm71'],
  'quran.makki': ['round2', 's73'],
  'quran.madani': ['round2', 's74'],
  'quran.indexLine': ['round2', 'index_line'],
  'quran.page': ['round2', 'page_n'],
  'quran.juz': ['round2', 'juz_n'],
  'quran.hizb': ['round2', 'hizb_n'],
  'quran.juzStarts': ['round2', 'juz_starts'],
  'quran.position': ['round1', 'r1_pos'],
  'search.placeholder': ['round2', 'm72'],
  'search.results': ['design3-screens', 's_results'],
  'search.kindWord': ['design3-screens', 's_k_word'],
  'search.kindSurah': ['design3-screens', 's_k_surah'],
  'search.kindAyah': ['design3-screens', 's_k_ayah'],
  'actions.title': ['extras', 'ex_actions_t'],
  'actions.addMarker': ['extras', 'ex_add_marker'],
  'actions.listen': ['extras', 'ex_listen'],
  'actions.range': ['extras', 'ex_range'],
  'actions.repeat': ['extras', 'ex_repeat'],
  'actions.tafsirs': ['extras', 'ex_tafsirs'],
  'actions.allTafsirs': ['design3-screens', 't_all'],
  'markers.title': ['extras', 'ex_markers'],
  'markers.review': ['extras', 'ex_m_review'],
  'markers.memorise': ['extras', 'ex_m_memo'],
  'markers.reflect': ['extras', 'ex_m_reflect'],
  'markers.local': ['extras', 'ex_m_local'],
  'markers.tintNote': ['extras', 'ex_tint_note'],
  'common.report': ['design3-screens', 'g_report'],
  'common.play': ['design3-screens', 'g_play'],
  'common.device': ['design3-screens', 'g_device'],
  'common.online': ['design3-screens', 'g_online'],
  'player.choose': ['design3-screens', 'p_choose'],
  'player.MURATTAL': ['design3-screens', 'p_murattal'],
  'player.MUJAWWAD': ['design3-screens', 'p_mujawwad'],
  'player.MUALLIM': ['design3-screens', 'p_muallim'],
  'player.surahs': ['design3-screens', 'p_surahs'],
  'player.perAyah': ['design3-screens', 'p_ayahfiles'],
  'player.now': ['design3-screens', 'p_now'],
  'player.modeSurah': ['design3-screens', 'p_m_surah'],
  'player.modeRange': ['design3-screens', 'p_m_range'],
  'player.modeEndless': ['design3-screens', 'p_m_endless'],
  'player.reconnecting': ['design3-screens', 'p_reconnect'],
  'player.reconnectNote': ['design3-screens', 'p_reconnect_note'],
  'player.reciter': ['design3-screens', 'g_reciter'],
  'player.resume': ['round2', 'm43'],
  'player.surah': ['round1', 'r1_surah'],
  'radio.live': ['design3-screens', 'r_live'],
  'radio.note': ['design3-screens', 'r_list'],
  'hadith.text': ['design3-screens', 'h_text'],
  'hadith.explanation': ['design3-screens', 'h_explain'],
  'hadith.words': ['design3-screens', 'w_meanings'],
  'hadith.categories': ['extras', 'ex_cats'],
  'sources.sub': ['round2', 'm66'],
  'sources.quranFont': ['round2', 's84'],
  'sources.uiFonts': ['round2', 's86'],
  'prayer.fajr': ['design3-screens', 'pr_fajr'],
  'prayer.sunrise': ['design3-screens', 'pr_sunrise'],
  'prayer.dhuhr': ['design3-screens', 'pr_dhuhr'],
  'prayer.asr': ['design3-screens', 'pr_asr'],
  'prayer.maghrib': ['design3-screens', 'pr_maghrib'],
  'prayer.isha': ['design3-screens', 'pr_isha'],
  'prayer.next': ['design3-screens', 'g_next'],
  'prayer.method': ['design3-screens', 'st_method'],
  'prayer.asrTime': ['design3-screens', 'st_asr'],
  'prayer.calcNote': ['round2', 'm64'],
  'prayer.lastThird': ['design3-screens', 't_f36'],
  'prayer.lastThirdStarts': ['design3-screens', 'n_starts'],
  'prayer.lastThirdFrom': ['design3-screens', 'n_from'],
  'qibla.degrees': ['design3-screens', 'q_deg'],
  'qibla.web': ['design3-screens', 'q_web'],
  'qibla.calc': ['design3-screens', 'q_calc'],
  'hijri.adjust': ['extras', 'ex_adjust'],
  'hijri.note': ['extras', 'ex_cal_note'],
  // The study tools and settings (2026-11-27) — the design's own texts, reused.
  'nav.hifz': ['design3-screens', 't_f30'],
  'nav.khatma': ['design3-screens', 't_f31'],
  'nav.notes': ['design3-screens', 't_f32'],
  'nav.tracker': ['design3-screens', 't_f37'],
  'nav.kids': ['design3-screens', 't_f41'],
  'nav.settings': ['design3-screens', 'st_title'],
  'hifz.hide': ['design3-screens', 'hf_hide'],
  'hifz.review': ['design3-screens', 'hf_review'],
  'hifz.progress': ['design3-screens', 'hf_progress'],
  'hifz.days': ['design3-screens', 'hf_days'],
  'khatma.days': ['design3-screens', 'k_days'],
  'khatma.today': ['design3-screens', 'k_today'],
  'khatma.pages': ['design3-screens', 'k_pages'],
  'khatma.progress': ['design3-screens', 'k_progress'],
  'notes.add': ['design3-screens', 'nt_add'],
  'share.text': ['design3-screens', 'sh_text'],
  'tracker.fast': ['design3-screens', 'tr_fast'],
  'kids.surahs': ['design3-screens', 'kd_surahs'],
  'kids.letters': ['design3-screens', 'kd_letters'],
  'kids.repeat': ['design3-screens', 'kd_repeat'],
  'nav.zakat': ['design3-screens', 't_f42'],
  'nav.virtues': ['design3-screens', 't_f29'],
  'nav.mosques': ['design3-screens', 't_f46'],
  'nav.islamicDays': ['design3-screens', 't_f35'],
  'nav.misbaha': ['extras', 'ex_misbaha'],
  'virtues.only': ['extras', 'ex_virtue_ph'],
  'misbaha.tap': ['extras', 'ex_tap'],
  'misbaha.open': ['extras', 'ex_free'],
  'misbaha.count': ['extras', 'ex_target'],
  'misbaha.today': ['extras', 'ex_today_total'],
  'misbaha.rounds': ['extras', 'ex_round'],
  'misbaha.reset': ['extras', 'ex_reset'],
  'misbaha.vibrate': ['extras', 'ex_vibrate'],
  'zakat.money': ['design3-screens', 'z_cash'],
  'zakat.due': ['design3-screens', 'z_due'],
  'zakat.noInheritance': ['design3-screens', 'z_noinh'],
  'settings.language': ['design3-screens', 't_f1'],
  'settings.appearance': ['design3-screens', 't_f18'],
  'settings.hijri': ['design3-screens', 'st_hijri'],
  'settings.file': ['design3-screens', 't_f47'],
  'settings.export': ['design3-screens', 'st_export'],
  'settings.import': ['design3-screens', 'st_import'],
  'settings.fileNote': ['design3-screens', 'st_file_note'],
  'common.noRemind': ['design3-screens', 'g_noremind'],
  // The home like design 3 and «كل الأقسام» (2026-12-01) — the design's own names of every section and group.
  'sections.title': ['design3', 'd3_all'],
  'sections.sub': ['design3', 'd3_all_sub'],
  'sections.noUse': ['design3', 'd3_s_nouse'],
  'nav.scholars': ['design3', 'd3_scholars'],
  'nav.lives': ['lives', 'lv_group'],
  'nav.prophets': ['lives', 'lv_prophets'],
  'nav.companions': ['lives', 'lv_companions'],
  'nav.caliphs': ['lives', 'lv_caliphs'],
};
for (let n = 1; n <= 51; n++) {
  FROM_DESIGN[`feature.f${n}`] = ['design3', `f${n}`];
}
for (const g of ['quran', 'listen', 'hifz', 'prayer', 'dhikr', 'know', 'guides', 'app', 'lives']) {
  FROM_DESIGN[`sections.group.${g}`] = ['design3', `d3_g_${g}`];
}

const tokens = read(join(docs, 'design-7.json'));
const directionIds = Object.keys(tokens.directions);
for (const id of directionIds.filter((name) => name !== 'sinwan')) {
  FROM_DESIGN[`directions.${id}`] = id === 'mountains' ? ['round2', 'dir_mountains'] : ['round3', `dir_${id}`];
}

const designKeys = {};
const designTexts = {};
for (const folder of new Set(Object.values(FROM_DESIGN).map(([f]) => f))) {
  designKeys[folder] = Object.fromEntries(read(join(docs, 'prototypes', 'i18n', folder, 'keys.json')).map((k) => [k.id, k]));
  designTexts[folder] = {};
  for (const code of CODES.filter((c) => c !== 'ar' && c !== 'en')) {
    designTexts[folder][code] = read(join(docs, 'prototypes', 'i18n', folder, `${code}.json`));
  }
}
const extra = read(join(here, 'extra-texts.json'));

/** ngx-translate writes a parameter as {{n}}; the design writes {n}. */
const params = (s) => s.replace(/\{(\w+)\}/g, '{{$1}}');

function textOf(code, key) {
  if (extra[key]) {
    const t = extra[key][code];
    if (!t) throw new Error(`extra text ${key} has no ${code}`);
    return t;
  }
  const [folder, id] = FROM_DESIGN[key];
  const k = designKeys[folder][id];
  if (!k) throw new Error(`design key ${folder}/${id} not found`);
  if (code === 'ar' || code === 'en') {
    const t = k[code] || (code === 'ar' ? undefined : undefined);
    if (!t) throw new Error(`design key ${folder}/${id} has no ${code}`);
    return t;
  }
  const t = designTexts[folder][code][id];
  if (!t) throw new Error(`design key ${folder}/${id} has no ${code} translation`);
  return t;
}

// The draft note is not shown in Arabic (the interface's own language): the design leaves it empty there.
const allKeys = [...Object.keys(FROM_DESIGN), ...Object.keys(extra), ...Object.keys(tokens.texts.ar)];
mkdirSync(join(root, 'src', 'i18n'), { recursive: true });
for (const code of CODES) {
  const out = {};
  for (const key of allKeys) {
    let t;
    if (key === 'firstLaunch.draft' && code === 'ar') {
      t = '';
    } else if (Object.hasOwn(tokens.texts.ar, key)) {
      t = tokens.texts[code][key];
      if (!t) throw new Error(`design 7 text ${key} has no ${code}`);
    } else {
      t = params(textOf(code, key));
    }
    // Soft boundaries in German compounds for the smallest colour and sunrise columns.
    if (code === 'de' && key === 'directions.fajr') t = t.replace('Morgen', 'Morgen\u00ad');
    if (code === 'de' && key === 'prayer.sunrise') t = t.replace('Sonnen', 'Sonnen\u00ad');
    const parts = key.split('.');
    let node = out;
    for (const p of parts.slice(0, -1)) node = node[p] ??= {};
    node[parts.at(-1)] = t;
  }
  writeFileSync(join(root, 'src', 'i18n', `${code}.json`), JSON.stringify(out, null, 2) + '\n', 'utf8');
}

// ---------------------------------------------------------------------------------------------------------------
// 2. The colour directions
// ---------------------------------------------------------------------------------------------------------------
const roles = Object.keys(tokens.directions[directionIds[0]].light);
let scss = '// Generated by tools/sync-design.mjs from tajweed-docs/docs/design/design-7.json — do not edit.\n'
  + '// Every direction of design 7, day and night, as CSS variables --t-<role>; styles.scss maps them onto Angular\n'
  + '// Material\'s system variables and tailwind.css onto Tailwind\'s colours.\n\n';
for (const id of directionIds) {
  for (const mode of ['light', 'dark']) {
    const sel = mode === 'light' ? `[data-direction='${id}']` : `[data-direction='${id}'][data-night='true']`;
    scss += `${sel} {\n` + roles.map((r) => `  --t-${r}: ${tokens.directions[id][mode][r]};`).join('\n') + '\n}\n';
  }
}
mkdirSync(join(root, 'src', 'styles'), { recursive: true });
writeFileSync(join(root, 'src', 'styles', '_directions.scss'), scss, 'utf8');

const ts = `// Generated by tools/sync-design.mjs from tajweed-docs/docs/design/design-7.json — do not edit.

/** A colour direction of design 7: its id, names and the colours shown on its card in the picker. */
export interface Direction {
  /** The id, as the design names it — also the CSS selector \`[data-direction='<id>']\`. */
  readonly id: string;
  /** The base name of the six responsive images. */
  readonly painting: string;
  /** Background, primary, dot and card in the day theme. */
  readonly day: readonly string[];
  /** The same four roles at night. */
  readonly night: readonly string[];
  /** Whether it is the direction made for low vision and colour blindness (only Mountains — AGENTS.md §8.10). */
  readonly highContrast: boolean;
}

/** The 29 directions of design 7, in the design's order. */
export const DIRECTIONS: readonly Direction[] = [
${directionIds.map((id) => {
  const { light, dark, painting } = tokens.directions[id];
  const swatches = (c) => JSON.stringify([c.bg, c.primary, c.dot, c.card]);
  return `  { id: '${id}', painting: '${painting}', day: ${swatches(light)}, night: ${swatches(dark)}, highContrast: ${id === 'mountains'} },`;
}).join('\n')}
];

/** The direction used before the user chooses one: the first of the design. */
export const DEFAULT_DIRECTION = '${directionIds[0]}';
`;
writeFileSync(join(root, 'src', 'app', 'shared', 'constants', 'directions.ts'), ts, 'utf8');

// The explanation page is lazy. Export only the colours it uses, with the original coordinates and references.
const reasons = {};
for (const [id, { light, dark, roles, note, ayat, hadith, points }] of Object.entries(tokens.directions)) {
  const references = ayat.map((ref) => {
    if (!/^\d+:\d+$/.test(ref)) throw new Error('Invalid reference for ' + id);
    const [surah, ayah] = ref.split(':').map(Number);
    return { surah, ayah };
  });
  const palette = (theme) => Object.fromEntries([...roles, 'text'].map((role) => [role, theme[role]]));
  reasons[id] = { roles, note, references, hadith, points, day: palette(light), night: palette(dark) };
}
writeFileSync(join(root, 'src', 'app', 'shared', 'constants', 'design-reasons.json'), JSON.stringify(reasons, null, 2) + '\n');

// ---------------------------------------------------------------------------------------------------------------
// 3. Icons, logo, landscapes
// ---------------------------------------------------------------------------------------------------------------
const ICONS = ['globe', 'down', 'search', 'sun', 'moon', 'home', 'book', 'ear', 'shadow', 'more',
  'radio', 'tafsir', 'kaaba', 'ex-cal', 'sheet', 'next', 'prev', 'mark', 'pin', 'qalam', 'dots', 'd3-hifz', 'ex-misbaha',
  'madd', 'hand', 'ex-dua', 'd3-names', 'd3-pnames', 'd3-all', 'lv-prophets', 'lv-companions', 'lv-caliphs', 'd3-scholars',
  'copy', 'share', 'print'];
const icons = { ...tokens.icons };
for (const name of ICONS) {
  let svg = readFileSync(join(docs, 'elements', 'design-3', 'icons', `${name}.svg`), 'utf8').trim();
  svg = svg.replace(/stroke='#[0-9A-Fa-f]{6}'/g, "stroke='currentColor'").replace(/ width='24' height='24'/, '');
  icons[name] = svg.replaceAll('fill="#3A3024"', 'fill="currentColor"');
}
writeFileSync(join(root, 'src', 'app', 'shared', 'component', 'general', 'icon', 'icons.ts'),
  '// Generated by tools/sync-design.mjs from design-7.json and the shared design-3 icons — do not edit.\n\n'
  + '/** The design\'s icons as SVG text, drawn with `currentColor` so they follow the theme. */\n'
  + `export const ICONS: Readonly<Record<string, string>> = ${JSON.stringify(icons, null, 2)};\n`, 'utf8');

let logo = readFileSync(join(docs, 'elements', 'design-3', 'logo.svg'), 'utf8');
logo = logo.replace(/ width='200' height='200'/, '')
  .replace(/stroke='#26211A'/g, "stroke='currentColor'")
  .replace(/fill='#8C5A2B'/g, "style='fill:var(--t-dot)'")
  .replace(/stroke='#8C5A2B'/g, "style='stroke:var(--t-dot)'");
writeFileSync(join(root, 'src', 'app', 'shared', 'component', 'general', 'icon', 'logo.ts'),
  '// Generated by tools/sync-design.mjs from tajweed-docs/docs/design/elements/design-3/logo.svg — do not edit.\n\n'
  + '/** The logo (an arc of light over the horizon), drawn with the theme\'s ink and dot colours. */\n'
  + `export const LOGO = ${JSON.stringify(logo.trim())};\n`, 'utf8');

mkdirSync(join(root, 'public', 'paintings'), { recursive: true });
mkdirSync(join(root, 'public', 'landscapes'), { recursive: true });
for (const f of readdirSync(join(docs, 'elements', 'design-3', 'landscapes'))) {
  if (f.endsWith('.svg')) copyFileSync(join(docs, 'elements', 'design-3', 'landscapes', f), join(root, 'public', 'landscapes', f));
}
// Until the first launch and the juz list move to paintings, Ṣinwān also needs its two vector drawings.
for (const id of directionIds) {
  for (const mode of ['day', 'night']) {
    const name = `${id}-${mode}`;
    if (id === 'sinwan') {
      copyFileSync(join(docs, 'elements', 'design-6', 'landscapes', name + '.svg'), join(root, 'public', 'landscapes', name + '.svg'));
    }
    for (const width of [384, 768, 1536]) {
      const file = `${tokens.directions[id].painting}-${mode}-${width}.webp`;
      copyFileSync(join(docs, 'elements', 'design-7', 'paintings', 'web', file), join(root, 'public', 'paintings', file));
    }
  }
}

/** Keep the prototype's flat order separate from the grouped section catalogue. */
const directory = ['// Generated by tools/sync-design.mjs from design-7.json — do not edit.'];
for (const list of ['tiles', 'lives']) {
  const rows = tokens[list].map(([key, icon]) => {
    if (!icons[icon] || !allKeys.includes(key)) throw new Error(`Unknown home entry ${key}/${icon}`);
    return `  { key: '${key}', icon: '${icon}' },`;
  });
  directory.push('', `/** The home ${list} in display order. */`, `export const ${list.toUpperCase()} = [`, ...rows, '] as const;');
}
writeFileSync(join(root, 'src', 'app', 'shared', 'constants', 'home-icons.ts'), directory.join('\n') + '\n');

// ---------------------------------------------------------------------------------------------------------------
// 4. The prayer-time methods (P2-D1): one data file shared by the three clients, copied as it is
// ---------------------------------------------------------------------------------------------------------------
copyFileSync(join(docs, '..', 'data-sources', 'prayer-methods.json'), join(root, 'src', 'app', 'shared', 'constants', 'prayer-methods.json'));

// ---------------------------------------------------------------------------------------------------------------
// 5. The privacy policy (RT-04): its Arabic and English parts, as headings and paragraphs, for the privacy page
// ---------------------------------------------------------------------------------------------------------------
const policy = readFileSync(join(docs, '..', 'legal', 'privacy-policy.md'), 'utf8').replace(/\r\n/g, '\n');
const parts = policy.split(/\n---\n/).slice(1).map((part) => {
  const blocks = [];
  for (const para of part.trim().split(/\n\n+/)) {
    const text = para.replace(/\n/g, ' ').replace(/\*\*/g, '').replace(/`/g, '').trim();
    if (text.startsWith('## ')) blocks.push({ kind: 'title', text: text.slice(3) });
    else if (text.startsWith('### ')) blocks.push({ kind: 'heading', text: text.slice(4) });
    else if (text) blocks.push({ kind: 'paragraph', text });
  }
  return blocks;
});
writeFileSync(join(root, 'src', 'app', 'shared', 'constants', 'privacy-policy.ts'),
  '// Generated by tools/sync-design.mjs from tajweed-docs/docs/legal/privacy-policy.md — do not edit.\n\n'
  + '/** A block of the privacy policy: its title, a section heading, or a paragraph. */\n'
  + 'export interface PolicyBlock {\n  /** What it is. */\n  readonly kind: \'title\' | \'heading\' | \'paragraph\';\n'
  + '  /** Its text, as written in the policy. */\n  readonly text: string;\n}\n\n'
  + '/** The policy in its two languages. */\nexport interface PolicyText {\n  /** The Arabic text. */\n  readonly ar: readonly PolicyBlock[];\n'
  + '  /** The English text. */\n  readonly en: readonly PolicyBlock[];\n}\n\n'
  + '/** The privacy policy in Arabic and in English (RT-04), as the documentation repository holds it. */\n'
  + `export const PRIVACY_POLICY: PolicyText = ${JSON.stringify({ ar: parts[0], en: parts[1] }, null, 2)};\n`,
  'utf8');

console.log(`design synced: ${CODES.length} languages, ${directionIds.length} directions, ${Object.keys(icons).length} icons`);
