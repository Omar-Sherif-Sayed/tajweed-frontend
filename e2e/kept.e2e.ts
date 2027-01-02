import { BrowserContext, expect, Locator, Page } from '@playwright/test';
import { ready, test } from './ready-page';

/*
 * What a visitor keeps on the device is never lost without their word (RT-24, the author 2027-01-02): a file is loaded only
 * after they choose how, a refused write is told, and two tabs of the site do not erase each other. Every text here is made up.
 */

/** What the device holds before a test: a note, a mark, a memorised range, a khatma and a day. */
const HERE = {
  notes: { '2:255': 'TEST NOTE HERE' },
  markers: { '1:1': 'review' },
  hifz: [{ surah: 112, from: 1, to: 4, learned: '2027-01-01', reviews: 1 }],
  khatma: { days: 30, started: '2027-01-01', readThrough: 20 },
  tracker: { '2027-01-01': { fajr: true } },
};

/**
 * Puts values in the browser's storage, as the site would have kept them, and opens a page on them.
 *
 * @param page the page
 * @param path the page to open
 * @param kept key → value
 */
async function open(page: Page, path: string, kept: Readonly<Record<string, unknown>> = HERE): Promise<void> {
  await page.goto('/ar/privacy');
  await page.evaluate((all) => {
    for (const [key, value] of Object.entries(all)) localStorage.setItem('tajweed.' + key, JSON.stringify(value));
  }, kept);
  await page.goto(path);
}

/**
 * What the browser's storage holds now.
 *
 * @param page the page
 * @returns key → value, of the keys of {@link HERE}
 */
function stored(page: Page): Promise<Record<string, unknown>> {
  return page.evaluate(
    (keys) => Object.fromEntries(keys.map((k) => [k, JSON.parse(localStorage.getItem('tajweed.' + k) ?? 'null')])),
    Object.keys(HERE),
  );
}

/**
 * Chooses a settings file on the settings page, as the visitor does.
 *
 * @param page the page
 * @param data what the file holds
 */
async function choose(page: Page, data: Readonly<Record<string, unknown>>): Promise<void> {
  const text = JSON.stringify({ app: 'tajweed', version: 1, saved: '2027-01-02T08:00:00.000Z', data });
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.locator('tj-file-button button').click()]);
  await chooser.setFiles({ name: 'tajweed-settings.json', mimeType: 'application/json', buffer: Buffer.from(text) });
}

/**
 * The window that asks how a file is loaded.
 *
 * @param page the page
 * @returns the window
 */
const asking = (page: Page): Locator => page.getByRole('dialog', { name: 'ما في هذا الملف' });

/**
 * Presses a choice of the window; the page is drawn again with what was loaded.
 *
 * @param page the page
 * @param name the choice
 */
async function answer(page: Page, name: string): Promise<void> {
  await Promise.all([page.waitForEvent('load'), asking(page).getByRole('button', { name }).click()]);
  await page.waitForFunction(() => !document.querySelector('[jsaction]'));
}

/**
 * Opens the same site in a second tab.
 *
 * @param context the browser
 * @param path the page to open
 * @returns the tab
 */
async function secondTab(context: BrowserContext, path: string): Promise<Page> {
  const tab = ready(await context.newPage());
  await tab.goto(path);
  return tab;
}

/**
 * Fills the browser's storage of the site until not one more letter is taken.
 *
 * @param page the page
 */
async function fill(page: Page): Promise<void> {
  await page.evaluate(() => {
    let size = 1 << 20;
    for (let n = 0; size >= 1; n++) {
      try {
        localStorage.setItem('other.' + n, 'x'.repeat(size));
      } catch {
        size = Math.floor(size / 2);
      }
    }
  });
}

test('a file with nothing in it, or with one thing, takes nothing away before the visitor chooses', async ({ page }) => {
  await open(page, '/ar/settings');
  for (const data of [{ notes: {}, markers: {}, hifz: [], khatma: null, tracker: {} }, { khatma: { days: 7, started: '2027-01-02', readThrough: 5 } }]) {
    await choose(page, data);
    await page.waitForTimeout(1200);
    expect(await stored(page)).toEqual(HERE);
    await expect(asking(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(asking(page)).toHaveCount(0);
    expect(await stored(page)).toEqual(HERE);
  }
});

test('the window shows the date and the counts; «add» keeps all that is here, and both texts of a note that differs', async ({ page }) => {
  await open(page, '/ar/settings');
  const file = {
    notes: { '2:255': 'TEST NOTE OF THE FILE', '3:8': 'TEST OTHER' },
    markers: { '1:1': 'reflect', '1:2': 'memorise' },
    hifz: [...HERE.hifz, { surah: 113, from: 1, to: 5, learned: '2027-01-02', reviews: 0 }],
    tracker: { '2027-01-01': { fajr: false, dhuhr: true }, '2027-01-02': { fast: true } },
  };
  const both = {
    notes: { '2:255': 'TEST NOTE HERE\n\nTEST NOTE OF THE FILE', '3:8': 'TEST OTHER' },
    markers: { '1:1': 'review', '1:2': 'memorise' },
    hifz: file.hifz,
    khatma: HERE.khatma,
    tracker: { '2027-01-01': { fajr: true, dhuhr: true }, '2027-01-02': { fast: true } },
  };
  await choose(page, file);
  await expect(asking(page)).toContainText('٢ يناير ٢٠٢٧');
  await expect(asking(page).getByRole('row', { name: /ملاحظاتي/ }).getByRole('cell')).toHaveText(['٢', '١']);
  await answer(page, 'أضِف إلى ما هنا');
  expect(await stored(page)).toEqual(both);
  // The same file once more adds nothing twice.
  await choose(page, file);
  await answer(page, 'أضِف إلى ما هنا');
  expect(await stored(page)).toEqual(both);
});

test('«replace all» leaves what the file holds, and «undo» brings everything back, with what was written since', async ({ page }) => {
  await open(page, '/ar/settings');
  await choose(page, { notes: { '3:8': 'TEST OTHER' } });
  await answer(page, 'استبدل الكل');
  expect(await stored(page)).toEqual({ notes: { '3:8': 'TEST OTHER' }, markers: null, hifz: null, khatma: null, tracker: null });
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'تراجع' }).click()]);
  expect(await stored(page)).toEqual(HERE);
  await expect(page.getByRole('button', { name: 'تراجع' })).toHaveCount(0);

  await choose(page, { notes: { '3:8': 'TEST OTHER' } });
  await answer(page, 'استبدل الكل');
  await page.goto('/ar/tracker');
  await page.locator('tj-tracker button[aria-pressed]').first().click();
  const day = (await stored(page))['tracker'] as Record<string, unknown>;
  expect(Object.keys(day)).toHaveLength(1);
  await page.goto('/ar/settings');
  await Promise.all([page.waitForEvent('load'), page.getByRole('button', { name: 'تراجع' }).click()]);
  expect(await stored(page)).toEqual({ ...HERE, tracker: { ...HERE.tracker, ...day } });
});

test('when the browser refuses a file, all that was here stays and the visitor is told', async ({ page }) => {
  await open(page, '/ar/settings');
  await fill(page);
  await choose(page, { notes: { '3:8': 'TEST OTHER '.repeat(500) } });
  await asking(page).getByRole('button', { name: 'استبدل الكل' }).click();
  await expect(asking(page).getByRole('alert')).toBeVisible();
  expect(await stored(page)).toEqual(HERE);
});

test('a broken value does not empty the file that is saved, and the visitor is told', async ({ page }) => {
  await open(page, '/ar/settings');
  await page.evaluate(() => localStorage.setItem('tajweed.markers', '{"1:1":"rev'));
  await page.reload();
  const [saved] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'حفظ في ملف' }).click()]);
  const chunks: Buffer[] = [];
  for await (const part of await saved.createReadStream()) chunks.push(part as Buffer);
  const { data } = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  expect(data.notes).toEqual(HERE.notes);
  expect(data.hifz).toEqual(HERE.hifz);
  expect(data).not.toHaveProperty('markers');
  await expect(page.locator('tj-settings').getByRole('alert')).toBeVisible();
});

test('two tabs: each writes onto what the other wrote, and shows it', async ({ page, context }) => {
  await open(page, '/ar/tracker', {});
  const other = await secondTab(context, '/ar/tracker');
  const ticks = (tab: Page): Locator => tab.locator('tj-tracker').getByRole('button', { pressed: true });
  const boxes = (tab: Page): Locator => tab.locator('tj-tracker button[aria-pressed]');
  await boxes(page).nth(0).click();
  await boxes(other).nth(1).click();
  await expect(ticks(page)).toHaveCount(2);
  await expect(ticks(other)).toHaveCount(2);
  const [day] = Object.values((await stored(page))['tracker'] as Record<string, object>);
  expect(Object.values(day)).toEqual([true, true]);

  await page.goto('/ar/khatma');
  await page.getByRole('button', { name: 'ابدأ الختمة' }).click();
  await other.goto('/ar/hifz');
  await other.getByRole('button', { name: 'حفظتُ هذا المقطع' }).click();
  await page.goto('/ar/hifz');
  await page.getByRole('button', { name: 'حفظتُ هذا المقطع' }).click();
  await expect(other.locator('tj-hifz li.design-row')).toHaveCount(2);
  await other.locator('tj-hifz li.design-row').first().getByRole('button', { name: 'احذف' }).click();
  await expect(page.locator('tj-hifz li.design-row')).toHaveCount(1);
  const kept = await stored(page);
  expect(kept['hifz']).toHaveLength(1);
  expect(kept['khatma']).not.toBeNull();
  expect(Object.keys(kept['tracker'] as object)).toHaveLength(1);
});

test('two tabs: a mark and a note of each stay, and two texts of one note both stay', async ({ page, context }) => {
  await open(page, '/ar/quran/112', {});
  const other = await secondTab(context, '/ar/quran/112');
  const write = async (tab: Page, text: string): Promise<void> => {
    await tab.locator('tj-ayah-actions textarea').fill(text);
  };
  const start = async (tab: Page, ayah: number): Promise<void> => {
    await tab.locator(`#ayah-${ayah}`).click();
    await tab.locator('tj-ayah-actions').getByRole('button', { name: 'أضف ملاحظة' }).click();
  };
  const save = (tab: Page): Promise<void> => tab.locator('tj-ayah-actions').getByRole('button', { name: 'احفظ', exact: true }).click();
  await start(page, 1);
  await start(other, 1);
  await write(page, 'TEST FIRST TAB');
  await write(other, 'TEST SECOND TAB');
  await save(page);
  await expect(other.locator('tj-ayah-actions textarea')).toHaveValue('TEST SECOND TAB');
  await save(other);
  expect((await stored(page))['notes']).toEqual({ '112:1': 'TEST FIRST TAB\n\nTEST SECOND TAB' });
});

test('a note the browser does not keep is told, and stays on the screen', async ({ page }) => {
  await open(page, '/ar/quran/112', {});
  await fill(page);
  await page.locator('#ayah-1').click();
  await page.locator('tj-ayah-actions').getByRole('button', { name: 'أضف ملاحظة' }).click();
  await page.locator('tj-ayah-actions textarea').fill('TEST '.repeat(300));
  await page.locator('tj-ayah-actions').getByRole('button', { name: 'احفظ', exact: true }).click();
  await expect(page.locator('tj-not-kept').getByRole('alert')).toBeVisible();
  await expect(page.locator('tj-ayah-actions p.whitespace-pre-line').last()).toContainText('TEST');
});
