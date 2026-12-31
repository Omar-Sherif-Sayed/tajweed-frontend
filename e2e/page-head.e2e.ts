import { expect, test } from '@playwright/test';

/*
 * What a page says of itself before anything is drawn: its status, its title, its one address; and the files made for search
 * engines (the review of 2026-12-31).
 */

test('every page has its own title, which follows the visitor from page to page', async ({ page }) => {
  await page.goto('/ar/quran/2');
  await expect(page).toHaveTitle('البقرة - المصحف - تجويد');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/ar\/quran\/2$/);
  await page.goto('/en/sections');
  await page.locator('a[href="/en/qibla"]').first().click();
  await expect(page).toHaveTitle('Qibla - Tajweed');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/en\/qibla$/);
});

test('an address that does not exist is answered with 404, and a damaged cookie closes nothing', async ({ request }) => {
  for (const path of ['/ar/quran/999', '/ar/quran/page/605', '/ar/lives/scholars/none', '/ar/sections/f99', '/ar/nothing']) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
  for (const path of ['/', '/ar/quran/1', '/ar/quran/page/604']) {
    expect((await request.get(path, { headers: { Cookie: 'tajweed_prefs=%' } })).status(), path).toBe(200);
  }
});

test('search engines are told which pages there are', async ({ request, baseURL }) => {
  expect(await (await request.get('/robots.txt')).text()).toContain(`Sitemap: ${baseURL}/sitemap.xml`);
  expect(await (await request.get('/sitemap.xml')).text()).toContain(`<loc>${baseURL}/ar/quran/114</loc>`);
});

test('nothing a page needs is refused by its own protection', async ({ page }) => {
  const refused: string[] = [];
  page.on('console', (m) => {
    if (m.text().includes('Content Security Policy')) {
      refused.push(m.text());
    }
  });
  for (const path of ['', 'quran', 'quran/2', 'quran/page/1', 'prayer', 'recitation', 'settings', 'why/suhuf', 'qibla', 'misbaha']) {
    await page.goto('/ar/' + path);
    await expect(page.locator('main')).toBeVisible();
  }
  expect(refused).toEqual([]);
});
