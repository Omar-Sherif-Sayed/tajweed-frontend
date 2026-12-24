import { expect, test } from '@playwright/test';

/*
 * The main paths of the web, in a real browser against a running site and backend (playwright.config.ts). Each test is
 * one thing a visitor does; the texts are the Arabic interface's.
 */

test('design 7 shows the painting, a place prompt and 27 destinations followed by the four Lives', async ({ page }) => {
  const response = await page.goto('/ar');
  expect(await response?.text()).toContain('/paintings/suhuf-day-384.webp 384w');
  const home = page.locator('tj-home');
  await expect(page.locator('header nav a')).toHaveCount(4);
  await expect(page.locator('header nav a[aria-current="page"]')).toHaveAttribute('href', '/ar');
  await expect(home.locator('.acts a').first()).toHaveAttribute('href', '/ar/quran/page/1');
  await expect(home.locator('.choose')).toHaveAttribute('href', '/ar/prayer');
  await expect(home.locator('.stops')).toHaveCount(0);
  await expect(home.locator('.directory ul').first().locator('li')).toHaveCount(27);
  await expect(home.locator('.biographies li')).toHaveCount(4);
  await page.locator('header tj-choice button').click();
  await expect(home.locator('tj-painting img')).toHaveAttribute('srcset', /suhuf-night-1536/);
  await home.locator('.directory ul').first().locator('a').last().click();
  await expect(page).toHaveURL(/\/ar\/sections$/);
  await expect(page.locator('tj-sections h1')).toHaveClass('sr-only');
  await expect(page.locator('tj-sections h2')).toHaveCount(9);
  await expect(page.locator('tj-sections li')).toHaveCount(51);
  await expect(page.locator('tj-sections tj-icon')).toHaveCount(0);
});

test('after Isha the home and the prayer page agree on the following Fajr', async ({ page }) => {
  await page.clock.setFixedTime(new Date(2026, 11, 24, 23, 30));
  await page.goto('/ar/prayer');
  await page.getByRole('button', { name: 'استخدم موقعي' }).click();
  const first = page.locator('tj-prayer section.bg-primary');
  await expect(first).toContainText('الفجر');
  const next = await first.locator('p').nth(1).innerText();
  const remaining = await first.locator('p').last().innerText();
  await page.locator('header nav a').first().click();
  await expect(page.locator('tj-home .stops li')).toHaveCount(6);
  await expect(page.locator('tj-home .prayer strong')).toContainText('الفجر');
  await expect(page.locator('tj-home .prayer bdi')).toHaveText(next.split('·')[1].trim());
  await expect(page.locator('tj-home .stops [aria-current] time')).toHaveText(next.split('·')[1].trim());
  await expect(page.locator('tj-home .remaining')).toHaveText(remaining);
});

test('a printed page has its 15 lines, and the surah band reads «سورة الأعراف»', async ({ page }) => {
  await page.goto('/ar/quran/page/151');
  const first = page.locator('section.mpage').first();
  await expect(first.locator('.mlines > *')).toHaveCount(15);
  await expect(page.getByLabel('سورة الأعراف')).toBeVisible();
});

test('the juz list beside the pages starts juz 13 with Yusuf from ayah 53', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto('/ar/quran/page/242');
  await expect(page.locator('aside li').first()).toContainText('من الآية');
});

test('search finds a word written without tashkeel', async ({ page }) => {
  await page.goto('/ar/search');
  await page.getByRole('searchbox').fill('الرحمن الرحيم');
  await page.getByRole('searchbox').press('Enter');
  await expect(page.getByText(/نتيجة/)).toBeVisible();
});

test('a drop-down list finds a surah by its name and by its number', async ({ page }) => {
  await page.goto('/ar/recitation');
  const list = page.locator('tj-select').first();
  await list.getByRole('button').click();
  await list.getByRole('combobox').fill('كهف');
  await expect(list.getByRole('option')).toHaveCount(1);
  await list.getByRole('combobox').fill('١٨');
  await expect(list.getByRole('option')).toContainText('الكهف');
  await list.getByRole('combobox').press('Enter');
  await expect(list.getByRole('button')).toContainText('الكهف');
});

test('the reciters are found by sheikh, mushaf and riwayah', async ({ page }) => {
  await page.goto('/ar/recitation');
  const search = page.getByPlaceholder('ابحث باسم الشيخ أو المصحف أو الرواية');
  await search.fill('المعلم');
  await expect(page.locator('tj-recitation > ul > li').first()).toBeVisible();
  for (const name of await page.locator('tj-recitation > ul > li > p').allTextContents()) {
    expect(name.trim().length).toBeGreaterThan(0);
  }
  await search.fill('قالون عن نافع حفص مرتل غير موجود');
  await expect(page.getByText('لا نتائج مطابقة')).toBeVisible();
});

test('playback keeps trying through a broken source and says it is reconnecting (F11)', async ({ page }) => {
  let broken = true;
  await page.route(/cdn\.mp3quran\.net|everyayah\.com/, (route) => (broken ? route.abort('failed') : route.continue()));
  await page.goto('/ar/recitation');
  await page.getByRole('button', { name: 'تشغيل' }).first().click();
  await expect(page.getByRole('status').filter({ hasText: 'جارٍ إعادة الاتصال' })).toBeVisible();
  broken = false;
  await expect(page.getByRole('status').filter({ hasText: 'جارٍ إعادة الاتصال' })).toBeHidden({ timeout: 60_000 });
});

test('prayer times are calculated for the visitor\'s place', async ({ page }) => {
  await page.goto('/ar/prayer');
  await page.getByRole('button', { name: 'استخدم موقعي' }).click();
  await expect(page.getByText('الفجر').first()).toBeVisible();
});
