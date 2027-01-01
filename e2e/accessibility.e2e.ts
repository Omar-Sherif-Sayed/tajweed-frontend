import { AxeBuilder } from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';

/*
 * What axe can find of WCAG 2.2, levels A and AA, on every kind of page at the width of a phone (the author, 2027-01-01): a control
 * without a name, letters too pale, a wrong role. It finds about a third of what hinders a visitor: the keyboard and the look are
 * in the other tests and by eye. `@content` marks the pages whose texts are in the author's database only.
 */

/** What the visitor keeps on the device, so that the pages of study are drawn with something in them. */
const KEPT = {
  place: { lat: 30.0444, lng: 31.2357 },
  khatma: { days: 30, started: '2026-12-28', readThrough: 60 },
  hifz: [{ surah: 67, from: 1, to: 10, learned: '2026-12-25', reviews: 1 }],
  notes: { '2:255': 'TEST' },
};

/** The pages that need nothing but the Quran, the lists and the books shipped with the backend. */
const PAGES = [
  '', 'quran', 'quran/page/1', 'quran/page/151', 'quran/112', 'search?q=الصمد', 'recitation', 'radio', 'prayer', 'qibla', 'hijri', 'islamic-days', 'hifz', 'khatma', 'notes',
  'tracker', 'kids', 'zakat', 'misbaha', 'adhkar', 'duas', 'ruqyah', 'names', 'books', 'topics', 'lives', 'settings', 'sections', 'sections/f6', 'why/suhuf', 'guide', 'how', 'about',
  'sources', 'privacy', 'nothing-here',
];

/** The pages of the texts. */
const CONTENT = [
  'hadith', 'hadith?q=الصبر', 'hadith/collections', 'hadith/collections/bukhari/1', 'hadith/1', 'virtues', 'adhkar/27', 'duas/5', 'names/3', 'books?list=nawawi', 'books/17?list=takhwif',
  'topics/day-of-judgement', 'topics/day-of-judgement/1', 'lives/prophets', 'lives/prophets/adam', 'lives/seerah', 'lives/caliphs', 'lives/companions', 'lives/scholars', 'dictionary',
  'dictionary?q=الصبر', 'dictionary/lisan/100',
];

/**
 * Looks at the page as it is drawn now.
 *
 * @param page the page
 * @returns what is wrong: the rule, and the first element of each
 */
async function wrong(page: Page): Promise<string[]> {
  const found = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  return found.violations.map((v) => `${v.id} (${v.nodes.length}): ${v.nodes[0].html.slice(0, 200)}`);
}

// Each page is looked at alone, so several at once.
test.describe.configure({ mode: 'parallel' });

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((kept) => Object.entries(kept).forEach(([key, value]) => localStorage.setItem(`tajweed.${key}`, JSON.stringify(value))), KEPT);
});

for (const [addresses, details] of [[PAGES, {}], [CONTENT, { tag: '@content' }]] as const) {
  for (const address of addresses) {
    test(`axe finds nothing wrong in /ar/${address}`, details, async ({ page }) => {
      await page.goto(`/ar/${address}`);
      await page.waitForFunction(() => !document.querySelector('[jsaction]'));
      await page.waitForLoadState('networkidle');
      expect(await wrong(page)).toEqual([]);
    });
  }
}

test('axe finds nothing wrong in the sheet of an ayah, nor in the open list of its reciters', async ({ page }) => {
  await page.goto('/ar/quran/112');
  await page.waitForFunction(() => !document.querySelector('[jsaction]'));
  await page.locator('#ayah-1').press('Enter');
  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('button', { name: 'القارئ' })).toBeVisible();
  expect(await wrong(page)).toEqual([]);
  await sheet.getByRole('button', { name: 'القارئ' }).click();
  await expect(page.getByRole('option').first()).toBeVisible();
  expect(await wrong(page)).toEqual([]);
});
