import { expect } from '@playwright/test';
import { test } from './ready-page';

test('a place of the search that does not answer is named, and answers when asked again', async ({ page }) => {
  let down = true;
  await page.route(/\/v1\/(hadith-collections\/search|books\/search|reciters)/, (route) =>
    down ? route.fulfill({ status: 503, headers: { 'Access-Control-Allow-Origin': '*' }, body: '' }) : route.continue(),
  );
  await page.goto('/ar/search');
  await page.getByRole('searchbox').fill('الصبر');
  await page.getByRole('searchbox').press('Enter');
  const told = page.locator('tj-search-places [data-unanswered]');
  await expect(told.locator('p').first()).toHaveText('الأحاديث · الكتب · أسماء وأبواب');
  await expect(told.getByRole('status')).toHaveText('تعذّر الوصول إلى الخادم الآن.');
  down = false;
  await told.getByRole('button').click();
  await expect(told).toHaveText('');
});

test('a search brings names and numbers, not whole lists, and a word the dictionary does not take is no failure', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (r) => r.url().includes('/v1/') && asked.push(new URL(r.url()).pathname + new URL(r.url()).search));
  await page.goto('/ar/search');
  await page.getByRole('searchbox').fill('mercy');
  await page.getByRole('searchbox').press('Enter');
  await expect(page).toHaveURL(/q=mercy/);
  await expect.poll(() => asked.some((u) => u.startsWith('/v1/books/search'))).toBe(true);
  await page.waitForLoadState('networkidle');
  expect(asked.filter((u) => u.includes('/search?') && !u.startsWith('/v1/quran-search')).every((u) => u.includes('size=1'))).toBe(true);
  expect(asked.filter((u) => /^\/v1\/(lives|topics|reciters)$/.test(u))).toEqual([]);
  expect(asked.some((u) => u.startsWith('/v1/dictionaries'))).toBe(false);
  await expect(page.locator('tj-search-places [data-unanswered]')).toHaveText('');
});
