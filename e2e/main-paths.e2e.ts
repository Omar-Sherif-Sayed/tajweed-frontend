import { APIRequestContext, expect, test as base } from '@playwright/test';

/*
 * The main paths of the web, in a real browser against a running site and backend (playwright.config.ts). Each test is
 * one thing a visitor does; the texts are the Arabic interface's. `@content` marks a test that reads a tafsir, a hadith, a
 * dictionary or the meanings: they are in the author's database only, never on GitHub, so CI leaves these out
 * (`--grep-invert @content`) and they run on his computer.
 */

/**
 * A page that is ready for the visitor's hand. The server's page has its content before the application has started, so a
 * test would otherwise press a key that nothing listens to yet (a click is kept by Angular, a key on an ayah is not). An
 * address opened with options of its own (`waitUntil`) is left as it is: that test is about the time before the start.
 */
const test = base.extend({
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page);
    page.goto = async (url, options): ReturnType<typeof goto> => {
      const response = await goto(url, options);
      if (!options) {
        // Angular takes these marks off when it has started and answered what was pressed before.
        await page.waitForFunction(() => !document.querySelector('[jsaction]'));
      }
      return response;
    };
    await use(page);
  },
});

test('design 7 shows the painting, a place prompt and the destinations that are ready', async ({ page }) => {
  const response = await page.goto('/ar');
  expect(await response?.text()).toContain('/paintings/suhuf-day-384.webp 384w');
  const home = page.locator('tj-home');
  await expect(page.locator('header nav a')).toHaveCount(4);
  await expect(page.locator('header nav a[aria-current="page"]')).toHaveAttribute('href', '/ar');
  await expect(home.locator('.acts a').first()).toHaveAttribute('href', '/ar/quran/page/1');
  await expect(home.locator('.choose')).toHaveAttribute('href', '/ar/prayer');
  await expect(home.locator('.stops')).toHaveCount(0);
  await expect(home.locator('.directory ul').first().locator('li')).toHaveCount(27);
  await expect(home.locator('.biographies li')).toHaveCount(5);
  await expect(home.locator('.biographies a').nth(1)).toHaveAttribute('href', '/ar/lives/seerah');
  await expect(home.locator('.directory').getByRole('link', { name: 'أبواب العلم' })).toHaveAttribute('href', '/ar/topics');
  await page.locator('header tj-choice button').click();
  await expect(home.locator('tj-painting img')).toHaveAttribute('srcset', /suhuf-night-1536/);
  await home.locator('.directory ul').first().locator('a').last().click();
  await expect(page).toHaveURL(/\/ar\/sections$/);
  await expect(page.locator('tj-sections h1')).toHaveClass('sr-only');
  await expect(page.locator('tj-sections h2')).toHaveCount(10);
  await expect(page.locator('tj-sections li')).toHaveCount(55);
  await expect(page.locator('tj-sections li tj-icon')).toHaveCount(0);
});

test('a subject leads from its path to a station, ayahs before hadiths, and remembers it @content', async ({ page }) => {
  await page.goto('/ar/topics');
  const index = page.locator('tj-topics-index');
  await expect(index.locator('.group li')).toHaveCount(66);
  await index.getByRole('searchbox').fill('النار');
  await expect(index.locator('.group li')).toHaveCount(1);
  await index.getByRole('searchbox').fill('');
  await index.locator('.group').getByRole('link', { name: 'يوم القيامة' }).click();
  await expect(page).toHaveURL(/\/ar\/topics\/day-of-judgement$/);
  const subject = page.locator('tj-topic-detail');
  await expect(subject.locator('.path li')).toHaveCount(14);
  await expect(subject.locator('.path li.done')).toHaveCount(0);
  await subject.locator('.main').click();
  await expect(page).toHaveURL(/\/day-of-judgement\/1$/);
  const station = page.locator('tj-topic-station');
  await expect(station.locator('[data-chapter] tj-hadith-card').first()).toBeVisible();
  const ayah = await station.locator('tj-topic-passage').first().boundingBox();
  const hadith = await station.locator('tj-hadith-card').first().boundingBox();
  expect(ayah!.y).toBeLessThan(hadith!.y);
  const first = await station.locator('tj-hadith-card').count();
  await station.getByRole('button', { name: /كل النصوص/ }).click();
  expect(await station.locator('tj-hadith-card').count()).toBeGreaterThan(first);
  await station.locator('.design-chip').first().click();
  await expect(subject.locator('.path li.done')).toHaveCount(1);
  await expect(subject.locator('.main')).toContainText('تابع');
});

test('a station of the lands shows the maps of al-Idrisi, each opening its part @content', async ({ page }) => {
  await page.goto('/ar/topics/lands/1');
  const station = page.locator('tj-topic-station');
  await expect(station.locator('h1')).toContainText('فضل مكة');
  await expect(station.locator('tj-topic-passage').first()).toContainText('﴿');
  await expect(station.locator('tj-book-maps li')).toHaveCount(1);
  await station.locator('tj-book-maps a').click();
  await expect(page).toHaveURL(/\/ar\/books\/16\?list=nuzhat/);
  // A part whose map is not known is a title only; Yaqut's entries stand after it, the land first and then its towns.
  await page.goto('/ar/topics/lands/15');
  await expect(station.locator('[data-scholars] li')).toHaveCount(8);
  await expect(station.locator('[data-scholars] h3').last()).toContainText('ياقوت');
  await expect(station.locator('[data-scholars] li').nth(1)).toContainText('الأندلس');
  await expect(station.locator('tj-book-maps li')).toHaveCount(0);
});

test('a station of the trade opens the text itself inside a long part @content', async ({ page }) => {
  await page.goto('/ar/topics/trade/7');
  const texts = page.locator('tj-topic-station [data-scholars] li a.design-row');
  await expect(texts).toHaveCount(11);
  // Texts of one part are told apart by their first words.
  const mercury = texts.filter({ hasText: 'وبشمال مدينة قرطبة' });
  await expect(mercury).toHaveCount(1);
  await mercury.click();
  await expect(page).toHaveURL(/\/ar\/books\/32\?list=nuzhat&at=124&to=124/);
  await expect(page.locator('[data-meant]')).toHaveCount(1);
  await expect(page.locator('[data-item="124"]')).toBeInViewport();
  await expect(page.locator('[data-item="124"]')).toContainText('الزيبق');
});

test('the mushaf of a subject shows the ayahs of the surah chosen @content', async ({ page }) => {
  await page.goto('/ar/topics/paradise');
  const mushaf = page.locator('tj-topic-mushaf');
  await expect(mushaf.locator('rect')).toHaveCount(114);
  await mushaf.locator('summary').first().click();
  await mushaf.locator('.numbers').getByRole('button', { name: /^الرحمن/ }).click();
  await expect(mushaf.locator('[data-topic-ayahs] tj-topic-passage').first()).toContainText('﴿');
  await expect(mushaf.locator('[data-topic-ayahs] .where').first()).toHaveAttribute('href', /\/ar\/quran\/55\?ayah=\d+/);
  await mushaf.locator('svg').click({ position: { x: 5, y: 60 } });
  await expect(mushaf.locator('[data-topic-ayahs] h3')).not.toContainText('الرحمن');
});

test('the Lives lead to a prophet, his ayahs first, and to an event the device remembers @content', async ({ page }) => {
  await page.goto('/ar/lives');
  await expect(page.locator('tj-lives-index h2')).toHaveCount(5);
  await page.goto('/ar/lives/prophets');
  await page.locator('tj-prophets-index .rows a', { hasText: 'إبراهيم' }).click();
  await expect(page).toHaveURL(/\/ar\/lives\/prophets\/ibrahim$/);
  const life = page.locator('tj-life-detail');
  await expect(life.locator('h1')).toContainText('عليه السلام');
  await expect(life.locator('[data-named] tj-topic-passage').first()).toContainText('﴿');
  const tops = await life.locator('#quran, #hadith, #story').evaluateAll((all) => all.map((e) => [e.id, Math.round(e.getBoundingClientRect().top)] as const));
  expect(tops.map(([id]) => id)).toEqual(['quran', 'hadith', 'story']);
  expect(tops[0][1]).toBeLessThan(tops[1][1]);
  expect(tops[1][1]).toBeLessThan(tops[2][1]);
  await page.goto('/ar/lives/seerah/uhud');
  await expect(life.locator('.dates dd')).toHaveCount(2);
  await life.locator('.design-chip').first().click();
  // It is marked on the path, and the visitor goes on from the first event not opened, as in the subjects.
  await expect(page.locator('tj-seerah-index .done')).toHaveCount(1);
  await expect(page.locator('tj-seerah-index .done')).toContainText('غزوة أحد');
  await expect(page.locator('tj-seerah-index .main')).toContainText('تابع');
  // The battles stand in a list of their own, and the subjects on the Prophet ﷺ open from here.
  await expect(page.locator('tj-seerah-index [data-battles] li')).toHaveCount(18);
  await page.locator('tj-seerah-index [data-subjects] a').first().click();
  await expect(page).toHaveURL(/\/ar\/topics\/prophet-day$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('يوم النبي ﷺ');
});

test('the Companions are found by a group and by a name, and the caliphs have their page @content', async ({ page }) => {
  await page.goto('/ar/lives/companions?group=ten');
  const people = page.locator('tj-companions-index [data-people] li');
  await expect(people).toHaveCount(10);
  await expect(page.locator('tj-companions-index tj-hadith-card').first()).toBeVisible();
  await page.locator('tj-companions-index').getByRole('button', { name: 'كل الأسماء' }).click();
  // The lives of the other Companions stand in Ibn Hajar's book: the page leads there.
  await expect(page.locator('[data-isaba]')).toHaveAttribute('href', /\/ar\/books\?list=isaba$/);
  await expect(people).toHaveCount(125);
  await page.getByRole('searchbox').fill('بلال');
  await expect(people).toHaveCount(1);
  await page.goto('/ar/lives/caliphs');
  await expect(page.locator('tj-caliphs tj-hadith-card')).toHaveCount(2);
  // Each of the four has his chapters of al-Suyuti's history, after those of the Seerah; one opens in the book.
  await page.locator('tj-caliphs').getByRole('link', { name: 'أبو بكر الصديق' }).last().click();
  await expect(page.locator('tj-life-chapters section').last()).toHaveAttribute('data-book', 'khulafa');
  await expect(page.locator('[data-book=khulafa] li')).toHaveCount(34);
  await page.locator('[data-book=khulafa] li a').first().click();
  await expect(page).toHaveURL(/\/ar\/books\/11\?list=khulafa/);
  // A scholar of another science: his life in the books of biographies, and a book of his that is here.
  await page.goto('/ar/lives/scholars');
  await page.getByRole('button', { name: 'الطب', exact: true }).click();
  await page.locator('[data-people] a', { hasText: 'ابن سينا' }).click();
  await expect(page.getByRole('heading', { name: 'سيرته في كتب التراجم' })).toBeVisible();
  await expect(page.locator('tj-life-chapters section')).toHaveCount(2);
  await page.locator('[data-book=wafayat] li a').first().click();
  await expect(page).toHaveURL(/\/ar\/books\/5\?list=wafayat/);
  // Al-Khwarizmi's own book, its figures in their places.
  await page.goto('/ar/lives/scholars/khwarizmi');
  await page.locator('[data-books] a').first().click();
  await expect(page).toHaveURL(/\/ar\/books\?list=jabr/);
  await expect(page.locator('[data-book=jabr] li')).toHaveCount(17);
  await page.goto('/ar/books/8?list=jabr');
  await expect(page.locator('img[data-figure]')).toHaveCount(12);
  await page.locator('img[data-figure]').first().scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator('img[data-figure]').first().evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  // Ibn al-Haytham's own book, without a map.
  await page.goto('/ar/lives/scholars/ibnhaytham');
  await page.locator('[data-books] a').first().click();
  await expect(page).toHaveURL(/\/ar\/books\?list=manazir/);
  await expect(page.locator('[data-book=manazir] li')).toHaveCount(39);
  await expect(page.locator('[data-maps]')).toHaveCount(0);
  // Al-Idrisi's own book, a map of its manuscript at the head of a part, and none where none is known.
  await page.goto('/ar/lives/scholars/idrisi');
  await page.locator('[data-books] a').first().click();
  await expect(page).toHaveURL(/\/ar\/books\?list=nuzhat/);
  await expect(page.locator('[data-book=nuzhat] li')).toHaveCount(71);
  await expect(page.locator('[data-maps] li')).toHaveCount(31);
  await page.locator('[data-maps] li a').nth(1).click();
  await expect(page).toHaveURL(/\/ar\/books\/2\?list=nuzhat/);
  await page.goto('/ar/books/2?list=nuzhat');
  await expect(page.locator('[data-map] img')).toHaveCount(1);
  await expect.poll(() => page.locator('[data-map] img').evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  // Yaqut's dictionary of the lands, its chosen entries without a map.
  await page.goto('/ar/books?list=buldan');
  await expect(page.locator('[data-book=buldan] li')).toHaveCount(84);
  // Ibn al-Nafis's book on anatomy, from his page.
  await page.goto('/ar/lives/scholars/ibnnafis');
  await page.locator('[data-books] a').first().click();
  await expect(page).toHaveURL(/\/ar\/books\?list=tashrih/);
  await expect(page.locator('[data-book=tashrih] li')).toHaveCount(95);
  await expect(page.locator('[data-maps]')).toHaveCount(0);
  // Ibn Rajab's explanation of the fifty hadiths, from his page.
  await page.goto('/ar/lives/scholars/ibnrajab');
  await page.locator('[data-books] a').first().click();
  await expect(page).toHaveURL(/\/ar\/books\?list=jami/);
  await expect(page.locator('[data-book=jami] li')).toHaveCount(51);
  // A passage that is not shown says so, in the visitor's language.
  await page.goto('/ar/books/19?list=nuzhat');
  await expect(page.locator('[data-hidden]').first()).toHaveText('[غير ظاهر لتعارضه مع سياسات الموقع]');
  await page.goto('/en/books/19?list=nuzhat');
  await expect(page.locator('[data-hidden]').first()).toHaveText(/^\[Not shown/);
  await page.goto('/ar/books/71?list=nuzhat');
  await expect(page.locator('[data-item]')).toHaveCount(2);
  await expect(page.locator('[data-map]')).toHaveCount(0);
  await page.goto('/ar/lives/scholars/ibnqayyim');
  await page.locator('[data-books] a').first().click();
  await expect(page).toHaveURL(/\/ar\/books\?list=/);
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

test('Settings keeps language, night, direction and text display, including a file round-trip', async ({ page }) => {
  await page.goto('/ar/settings');
  const settings = page.locator('tj-settings');
  await expect(settings.locator('.languages button')).toHaveCount(22);
  await settings.locator('.languages [lang="en"] button').click();
  await expect(page).toHaveURL(/\/en\/settings$/);
  await settings.locator('tj-theme-chips button').last().click();
  await settings.locator('.direction-card').filter({ has: page.locator('img[src*="/zar-"]') }).click();
  const tashkeel = settings.getByRole('switch');
  await tashkeel.click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-direction', 'zar');
  await expect(page.locator('html')).toHaveAttribute('data-night', 'true');
  await expect(settings.locator('.languages [lang="en"] button')).toHaveAttribute('aria-pressed', 'true');
  await expect(tashkeel).not.toBeChecked();
  await expect(settings.locator('a[href="/en/why/zar"]')).toBeVisible();
  const [saved] = await Promise.all([
    page.waitForEvent('download'),
    settings.locator('tj-button button').click(),
  ]);
  const input = settings.locator('input[type=file]');
  await input.setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(settings.getByRole('alert')).toBeVisible();
  await tashkeel.click();
  await settings.locator('tj-theme-chips button').first().click();
  await settings.locator('.direction-card').first().click();
  await Promise.all([page.waitForEvent('load'), input.setInputFiles(await saved.path())]);
  await expect(page.locator('html')).toHaveAttribute('data-direction', 'zar');
  await expect(page.locator('html')).toHaveAttribute('data-night', 'true');
  await expect(tashkeel).not.toBeChecked();
});

test('the design reference reads the exact backend ayah, selects a colour and opens that ayah', { tag: '@content' }, async ({ page, request }) => {
  const response = await request.get('http://localhost:8080/v1/surahs/48/ayahs/29');
  expect(response.ok()).toBe(true);
  const { data } = await response.json();
  await page.goto('/ar/why/zar');
  const why = page.locator('tj-why');
  await expect(why.locator('tj-why-ayah .font-quran')).toHaveJSProperty('textContent', data.text);
  const role = why.locator('.info h2');
  const initial = await role.innerText();
  const point = why.locator('.point button').nth(1);
  await point.press('Enter');
  await expect(point).toHaveAttribute('aria-pressed', 'true');
  await expect(role).not.toHaveText(initial);
  await why.locator('.roles button').first().press('Space');
  await expect(role).toHaveText(initial);
  await why.locator('tj-why-ayah a').click();
  await expect(page).toHaveURL(/\/ar\/quran\/48\?ayah=29&tafsir=1$/);
  await expect(page.locator('#ayah-29')).toBeInViewport();
  await expect(page.locator('tj-ayah-actions article').first()).toBeInViewport();
});

test('a surah opened at an ayah scrolls freely and remembers where the reader stopped', async ({ page }) => {
  await page.goto('/ar/quran/48?ayah=20');
  await expect(page.locator('#ayah-20')).toBeInViewport();
  await page.evaluate(() => scrollTo(0, 0));
  await page.waitForTimeout(600);
  await page.evaluate(() => scrollTo(0, 40));
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => scrollY)).toBeLessThan(60);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('tajweed.position') ?? '{}'));
  expect(saved.surah).toBe(48);
  expect(saved.ayah).toBeLessThan(20);
});

test('a note from the ayah sheet wraps on a phone and links back to the same ayah', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/ar/quran/1');
  await page.locator('#ayah-1').press('Enter');
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: 'أضف ملاحظة' }).press('Space');
  const note = 'تجربة'.repeat(20);
  await sheet.locator('textarea').fill(note);
  await sheet.getByRole('button', { name: 'احفظ', exact: true }).press('Enter');
  await expect(sheet.getByText(note)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await page.goto('/ar/notes');
  const row = page.locator('tj-notes li');
  await expect(row.getByText(note)).toBeVisible();
  await expect(row.getByRole('link')).toHaveAttribute('href', '/ar/quran/1#ayah-1');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await row.getByRole('button').press('Enter');
  await expect(row).toHaveCount(0);
});

test('the sheet of an ayah keeps the keyboard inside it and gives the focus back to the ayah', async ({ page }) => {
  for (const [address, ayah] of [['/ar/quran/page/604', '[data-ayah="112:1"]'], ['/ar/quran/112', '#ayah-2']]) {
    await page.goto(address);
    const pressed = page.locator(ayah).first();
    await pressed.press('Enter');
    const sheet = page.getByRole('dialog', { name: /خيارات الآية/ });
    await expect(sheet.locator(':focus')).toHaveCount(1);
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab');
      // Past the last control the browser may hand the key to its own bar, never to the page behind.
      expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest('dialog'))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0);
    await expect(pressed).toBeFocused();
  }
});

test('«Mountains», made for weak sight, marks a found word by a line and not by a tint alone', async ({ page }) => {
  await page.goto('/ar/search?q=الصمد');
  const word = page.locator('tj-search .found').first();
  await expect(word).toBeVisible();
  const line = (): Promise<string> => word.evaluate((e) => getComputedStyle(e).boxShadow);
  expect(await line()).toBe('none');
  await page.evaluate(() => (document.documentElement.dataset['direction'] = 'mountains'));
  expect(await line()).toContain('inset');
});

test('a page whose answer did not come asks for it again at a press', async ({ page }) => {
  await page.goto('/ar/privacy');
  await page.route('**/v1/radios*', (route) => route.abort());
  await page.evaluate(() => {
    history.pushState({ navigationId: 99 }, '', '/ar/radio');
    dispatchEvent(new PopStateEvent('popstate', { state: { navigationId: 99 } }));
  });
  const again = page.locator('tj-radio').getByRole('button', { name: 'حاول مرة أخرى' });
  await expect(again).toBeVisible();
  await page.unroute('**/v1/radios*');
  await again.click();
  await expect(page.locator('tj-radio [name="radio"], tj-radio li').first()).toBeVisible();
  await expect(again).toHaveCount(0);
});

test('a search of the dictionary whose answer did not come never says that nothing was found', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/dictionary');
  await page.route('**/v1/dictionaries/search*', (route) => route.abort());
  const dictionary = page.locator('tj-dictionary');
  await dictionary.getByRole('searchbox').fill('الصبر');
  await dictionary.getByRole('searchbox').press('Enter');
  const again = dictionary.getByRole('button', { name: 'حاول مرة أخرى' });
  await expect(again).toBeVisible();
  await expect(dictionary).not.toContainText('لم يُعثر على شيء');
  await page.unroute('**/v1/dictionaries/search*');
  await again.click();
  await expect(dictionary.locator('ol a').first()).toBeVisible();
});

test('one Escape closes a window from any of its controls, its closing button too', async ({ page }) => {
  await page.goto('/ar/quran/112');
  const sheet = page.getByRole('dialog');
  for (const name of ['إغلاق', 'للحفظ']) {
    await page.locator('#ayah-2').press('Enter');
    await sheet.getByRole('button', { name }).focus();
    // Long enough for a tooltip to open, if there were one: it would take the key for itself.
    await page.waitForTimeout(600);
    await page.keyboard.press('Escape');
    await expect(sheet).toHaveCount(0, { timeout: 3_000 });
  }
});

test('a page of the mushaf drawn anew when its font comes late leaves the reader at the same ayah', async ({ page }) => {
  let send = (): void => undefined;
  const late = new Promise<void>((done) => (send = done));
  await page.route('**/qf-fonts/**', async (route) => {
    await late;
    await route.continue();
  });
  await page.goto('/ar/quran/page/604');
  const ayah = page.locator('[data-ayah="112:1"]').first();
  await ayah.press('Enter');
  await expect(page.getByRole('dialog').locator(':focus')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(ayah).toBeFocused();
  const words = await ayah.textContent();
  send();
  // Where the fonts are not (they are never committed), the page stays as it was: the reader's place is the same.
  await expect.poll(async () => (await ayah.textContent()) !== words || !process.env['E2E_FONTS'], { timeout: 15_000 }).toBe(true);
  await expect(ayah).toBeFocused();
});

test('the first Tab offers to skip to the content, and the keyboard goes on from there', async ({ page }) => {
  await page.goto('/ar/topics');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('button', { name: 'تخطَّ إلى المحتوى' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => !!document.activeElement?.closest('main'))).toBe(true);
  await expect(skip).not.toBeInViewport();
  await page.goto('/ar/quran/page/151');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('الصفحة ١٥١ · الأعراف');
});

test('letters twice as large keep every page inside the screen of a phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ['misbaha', 'quran/page/151', 'tracker', 'kids', 'prayer', '', 'settings', 'recitation']) {
    await page.goto(`/ar/${path}`);
    await page.evaluate(() => (document.documentElement.style.fontSize = '200%'));
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth), { message: path }).toBeLessThanOrEqual(390);
  }
});

test('both short design links honour the saved direction and previewing another leaves it alone', async ({ page }) => {
  await page.goto('/ar/settings');
  await page.locator('.direction-card').filter({ has: page.locator('img[src*="/sinwan-"]') }).click();
  await expect(page.locator('html')).toHaveAttribute('data-direction', 'sinwan');
  for (const path of ['why', 'sections/f19']) {
    await page.goto('/ar/' + path);
    await expect(page).toHaveURL(/\/ar\/why\/sinwan$/);
  }
  await page.locator('[data-direction-id="asr"]').click();
  await expect(page.locator('.figure img')).toHaveAttribute('src', /asr-day/);
  await expect(page.locator('html')).toHaveAttribute('data-direction', 'sinwan');
  const missing = await page.goto('/ar/why/unknown');
  expect(missing?.status()).toBe(404);
  await expect(page.locator('tj-not-found')).toBeVisible();
});

test('numbers are «١٢٣» in Arabic only, and the index takes a page from either keyboard', async ({ page }) => {
  await page.goto('/ar/quran');
  const row = page.locator('tj-quran-index .design-row').nth(17);
  await expect(row).toContainText('١١٠');
  expect(await page.locator('main').innerText()).not.toMatch(/[0-9]/);
  await expect(page.locator('header')).toContainText(/[٠-٩]:[٠-٩]{2}/);
  await page.getByRole('searchbox').fill('٢9٣');
  await expect(page.locator('tj-index-search .design-row')).toHaveText('الصفحة ٢٩٣');
  await page.getByRole('searchbox').press('Enter');
  await expect(page).toHaveURL(/\/ar\/quran\/page\/293$/);
  await page.goto('/en/quran');
  await expect(page.locator('tj-quran-index .design-row').nth(17)).toContainText('110');
});

test('the index finds a surah, its number, an ayah and words, and opens a found ayah tinted on its page', async ({ page }) => {
  await page.goto('/ar/quran');
  const box = page.getByRole('searchbox');
  const rows = page.locator('tj-index-search .design-row');
  await box.fill('سورة البقره');
  await expect(rows.first()).toContainText('٢٨٦');
  await box.fill('٣٠');
  await expect(rows).toHaveCount(3);
  await box.fill('الرحمن الرحيم');
  await expect(page.locator('tj-index-search ol a')).toHaveCount(5);
  await expect(page).toHaveURL(/\?q=/);
  await box.fill('٢:٢٥٥');
  await expect(rows).toHaveCount(1);
  await rows.first().click();
  await expect(page).toHaveURL(/\/ar\/quran\/page\/42$/);
  const ayah = page.locator('[data-ayah="2:255"]').first();
  await expect(ayah).toHaveCSS('background-color', /^rgb\(/);
  await expect(ayah).toBeInViewport();
  await page.goBack();
  await expect(box).toHaveValue('٢:٢٥٥');
});

test('the opening spread has two panels per leaf, the printed order and the full ayah count', async ({ page }) => {
  await page.goto('/ar/quran/page/1');
  const leaves = page.locator('tj-opening-page');
  await expect(leaves).toHaveCount(2);
  await expect(leaves.locator('.order')).toHaveText(['١', '٢']);
  await expect(leaves.locator('.count')).toHaveText(['آياتها ٧', 'آياتها ٢٨٦']);
  await expect(leaves.locator('.folio')).toHaveText(['١', '٢']);
  for (const leaf of await leaves.all()) {
    await expect(leaf.locator('.ml')).toHaveCount(7);
    await expect(leaf.locator('.juz')).toHaveText('الجزء الأول');
    await expect(leaf.locator('svg')).toBeVisible();
  }
  await expect(leaves.first().locator('.ml').first().locator('[data-ayah="1:1"]')).toBeVisible();
  await expect(leaves.last().locator('.ml').first().locator('.basmala')).toBeVisible();
  await leaves.first().locator('[data-ayah="1:2"]').click();
  await expect(page.locator('tj-ayah-actions').getByRole('button', { name: 'هذه الآية فقط' })).toBeVisible();
});

test('the opening keeps Amiri and readable titles when the page fonts are unavailable', async ({ page }) => {
  await page.route('**/qf-fonts/**', (route) => route.abort());
  await page.goto('/ar/quran/page/1');
  await expect(page.locator('tj-opening-page .w').first()).toBeVisible();
  await expect(page.locator('tj-opening-page .basmala')).toBeVisible();
  await expect(page.locator('tj-opening-page .qcf, tj-opening-page .qname')).toHaveCount(0);
  await expect(page.locator('tj-opening-page .ayah-end')).toHaveCount(12);
});

test('the arrows turn the opening spread to page 3 and back without duplicating the artwork', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.goto('/ar/quran/page/1');
  await page.keyboard.press('ArrowLeft');
  await expect(page).toHaveURL(/\/quran\/page\/3$/);
  await expect(page.locator('.mpage').first().locator('.mlines > *')).toHaveCount(15);
  await expect(page.locator('#tj-opening-cw')).toHaveCount(0);
  await page.keyboard.press('ArrowRight');
  await expect(page).toHaveURL(/\/quran\/page\/1$/);
  await expect(page.locator('tj-opening-page:visible')).toHaveCount(2);
  await expect(page.locator('#tj-opening-cw')).toHaveCount(1);
});

test('each opening leaf fits a 390 px screen and keeps its own responsive frame', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/ar/quran/page/1');
  const leaf = page.locator('tj-opening-page:visible');
  for (const number of ['١', '٢']) {
    if (number === '٢') {
      await page.keyboard.press('ArrowLeft');
    }
    await expect(leaf).toHaveCount(1);
    await expect(leaf.locator('.folio')).toHaveText(number);
    await expect(leaf.locator('.ml')).toHaveCount(7);
    await expect(leaf.locator('.narrow')).toHaveAttribute('href', '#tj-opening-cn');
    expect(await page.locator('#tj-opening-cn').evaluate((g) => !g.closest('.mpage'))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  }
});

test('a page keeps its size beside a juz of 2 surahs and a juz of 37', async ({ page }) => {
  await page.setViewportSize({ width: 1680, height: 950 });
  const sizes: string[] = [];
  for (const n of [5, 583]) {
    await page.goto(`/ar/quran/page/${n}`);
    await expect(page.locator('aside li').first()).toBeVisible();
    await expect(page.locator('.mpage .ml.text').first()).toBeVisible();
    const box = (await page.locator('.mpage').first().boundingBox())!;
    sizes.push(`${Math.round(box.width)} x ${Math.round(box.height)}`);
  }
  expect(sizes[1]).toBe(sizes[0]);
});

test('a printed page has its 15 lines, and the surah band reads «سورة الأعراف»', async ({ page }) => {
  await page.goto('/ar/quran/page/151');
  const first = page.locator('section.mpage').first();
  await expect(first.locator('.mlines > *')).toHaveCount(15);
  // Drawn with the Complex's font where it is there (it never goes to GitHub), written plainly where it is not.
  const band = page.locator('.band');
  await expect(band.getByLabel('سورة الأعراف').or(band.getByText('سورة الأعراف', { exact: true }))).toBeVisible();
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

test('the search of the header looks in the whole application: names open their pages, the texts of the books their own search', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar');
  await page.locator('a.find').click();
  await expect(page).toHaveURL(/\/ar\/search$/);
  await page.getByRole('searchbox').fill('الجوزي');
  await page.getByRole('searchbox').press('Enter');
  await page.locator('[data-names] a', { hasText: 'ابن الجوزي' }).click();
  await expect(page).toHaveURL(/\/ar\/lives\/scholars\/ibnjawzi$/);
  await page.goto('/ar/search?q=الصبر');
  await expect(page.locator('[data-places] a')).toHaveCount(3);
  await expect(page.locator('[data-names] a', { hasText: 'الصبر والشكر' })).toBeVisible();
  await page.locator('[data-places] a[href*="/ar/books"]').click();
  await expect(page.getByRole('searchbox').first()).toHaveValue('الصبر');
  // The scholars have a search of their own, by a name.
  await page.goto('/ar/lives/scholars');
  await page.getByRole('searchbox').fill('الجوزي');
  await expect(page.locator('[data-people] li')).toHaveCount(1);
});

test('the dictionary finds a root in every book, a sentence inside a text, and keeps the search on the way back', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/dictionary');
  const box = page.getByRole('searchbox');
  const rows = page.locator('tj-dictionary ol a');
  await box.fill('الكتب');
  await box.press('Enter');
  await expect(page).toHaveURL(/\/ar\/dictionary\?q=/);
  await expect(rows.first()).toHaveAttribute('href', /\/ar\/dictionary\/lisan\/700\?q=/);
  await expect(rows.first()).toContainText('الجزء');
  await box.fill('طلب العلم');
  await box.press('Enter');
  await expect(rows.first().locator('.found').first()).toHaveText(/^ط\S+ \S+$/);
  // One kind of books, then one book from the list.
  await page.getByRole('button', { name: /^غريب القرآن والحديث/ }).click();
  await expect(rows.first()).toHaveAttribute('href', /\/dictionary\/(?!lisan|qamus)/);
  await page.getByRole('button', { name: 'اختيار كتب' }).click();
  await page.getByRole('button', { name: /^القاموس المحيط/ }).click();
  await expect(rows.first()).toHaveAttribute('href', /\/dictionary\/qamus\//);
  await rows.first().click();
  await expect(page.locator('tj-dictionary-entry h1')).toBeVisible();
  await expect(page.locator('tj-dictionary-entry article .found').first()).toBeVisible();
  // The same root in the other books, one press away.
  await page.locator('tj-dictionary-entry nav').first().getByRole('link', { name: 'لسان العرب' }).click();
  await expect(page).toHaveURL(/\/dictionary\/lisan\/\d+/);
  // A long entry is shown in paragraphs.
  await expect(page.locator('tj-dictionary-entry article p.text-justify').nth(3)).toBeVisible();
  await page.goBack();
  await page.goBack();
  await expect(box).toHaveValue('طلب العلم');
});

test('the dictionary puts the root a word comes from first, and writes the editions in Arabic digits', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/dictionary?q=الصابرين');
  await expect(page.locator('tj-dictionary ol a .design-name').first()).toHaveText('صبر');
  await page.goto('/ar/dictionary');
  const books = page.locator('tj-dictionary section').last();
  await expect(books).toContainText('١٤١٤');
  await expect(books).not.toContainText(/[0-9]/);
  await expect(books.getByRole('heading', { level: 3 })).toHaveCount(5);
});

test('the dictionary opens by a letter and a root, and an unknown entry says so', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/dictionary?letter=ك');
  await page.locator('tj-dictionary').getByRole('link', { name: 'كتب', exact: true }).click();
  await expect(page.locator('tj-dictionary-entry h1')).toBeVisible();
  await page.goto('/ar/dictionary/lisan/999999');
  await expect(page.getByText('لم يُعثر على شيء')).toBeVisible();
});

test('a word of an ayah opens its root in the dictionary, and the entry leads back to the ayahs of that root', { tag: '@content' }, async ({ page, request }) => {
  const ayah = (await (await request.get('http://localhost:8080/v1/surahs/24/ayahs/35')).json()).data;
  await page.goto('/ar/quran/24?ayah=35');
  await page.locator('#ayah-35').press('Enter');
  await page.getByRole('button', { name: 'معاني الكلمات' }).click();
  const words = page.locator('[data-ayah-words]');
  // The ayah is shown character for character as the server gives it, with links on the words that have a root.
  await expect(words).toHaveJSProperty('textContent', ayah.text);
  await expect(page.locator('tj-ayah-actions a[href="https://corpus.quran.com"]')).toBeVisible();
  await words.getByRole('link').nth(1).click();
  await expect(page).toHaveURL(/\/ar\/dictionary\/mufradat\/\d+$/);
  await expect(page.locator('tj-dictionary-entry h1')).toHaveText('نور');
  const quran = page.locator('[data-in-quran]');
  await expect(quran.locator('li')).toHaveCount(10);
  await expect(quran.locator('li .found').first()).toBeVisible();
  await quran.getByRole('button', { name: 'نتائج أخرى' }).click();
  await expect(quran.locator('li')).toHaveCount(20);
  await quran.getByRole('link').first().click();
  await expect(page).toHaveURL(/\/ar\/quran\/\d+\?ayah=\d+$/);
});

test('the meanings of an ayah’s difficult words are under its words, as their books write them', { tag: '@content' }, async ({ page, request }) => {
  const books = (await (await request.get('http://localhost:8080/v1/surahs/6/ayahs/94/meanings')).json()).data.books;
  expect(books.map((b: { /**
   *
   */
  code: string }) => b.code)).toEqual(['seraj', 'qutayba']);
  await page.goto('/ar/quran/6?ayah=94');
  await page.locator('#ayah-94').press('Enter');
  await page.getByRole('button', { name: 'معاني الكلمات' }).click();
  const first = page.locator('[data-meanings="seraj"]');
  await expect(first.locator('li')).toHaveText(books[0].meanings.map((m: { /**
   *
   */
  phrase: string; /**
   *
   */
  meaning: string }) => `${m.phrase}: ${m.meaning}`));
  await expect(first).toContainText('زَالَ تَوَاصُلُكُمْ');
  await expect(first.getByRole('link', { name: 'QuranEnc.com' })).toBeVisible();
  await expect(first).toContainText('الإصدار');
  // The second book is open too; its name folds it, and its entries open in the dictionary.
  const second = page.locator('[data-meanings="qutayba"]');
  await expect(second.locator('li')).toHaveCount(books[1].meanings.length);
  await second.getByRole('button').click();
  await expect(second.locator('li')).toHaveCount(0);
  await second.getByRole('button').click();
  await second.locator('li').getByRole('link').first().click();
  await expect(page).toHaveURL(new RegExp(`/ar/dictionary/qutayba/${books[1].meanings[0].entry}$`));
});

test('why an ayah was revealed is under it, each book apart, with the way to the whole chapter', { tag: '@content' }, async ({ page, request }) => {
  const books = (await (await request.get('http://localhost:8080/v1/surahs/2/ayahs/158/causes')).json()).data.books;
  expect(books.map((b: { /**
   *
   */
  source: { /**
   *
   */
  code: string } }) => b.source.code)).toEqual(['LUBAB_SUYUTI', 'ASBAB_WAHIDI']);
  await page.goto('/ar/quran/2?ayah=158');
  await page.locator('#ayah-158').press('Enter');
  await page.getByRole('button', { name: 'أسباب النزول' }).click();
  const first = page.locator('[data-causes="LUBAB_SUYUTI"]');
  await expect(first.locator('li')).toHaveCount(books[0].texts.length);
  await expect(first).toContainText('السيوطي');
  await first.getByRole('button').click();
  await expect(first.locator('li')).toHaveCount(0);
  const second = page.locator('[data-causes="ASBAB_WAHIDI"]');
  await expect(second.locator('li')).toHaveCount(books[1].texts.length);
  await second.getByRole('link', { name: 'اقرأه كاملًا' }).click();
  await expect(page).toHaveURL(new RegExp(`/ar/books/${books[1].chapter}\\?list=wahidi`));
  await expect(page.locator('tj-book-chapter h1')).toContainText('سورة البقرة');
});

test('the duas are filtered by where they come from and searched, and an ayah of theirs opens in the reader', async ({ page }) => {
  await page.goto('/ar');
  await page.locator('tj-home .directory').getByRole('link', { name: 'الأدعية' }).click();
  await expect(page).toHaveURL(/\/ar\/duas$/);
  await expect(page.locator('tj-dua-books [data-book="qahtani"] li')).toHaveCount(6);
  await page.locator('tj-dua-books').getByRole('link', { name: 'من القرآن' }).click();
  const items = page.locator('tj-book-chapter ol[aria-label] > li');
  await expect(items).toHaveCount(48);
  await page.getByRole('radio', { name: 'من السنة' }).click();
  await expect(items).toHaveCount(101);
  await page.getByRole('radio', { name: 'الكل' }).click();
  // The 149 duas with the book's opening and closing lines; a search is by a word without its tashkeel, or by a number.
  await expect(items).toHaveCount(151);
  await page.getByRole('searchbox').fill('السميع العليم');
  await expect(items.first()).toContainText('البقرة ١٢٧');
  await items.first().getByRole('link').click();
  await expect(page).toHaveURL(/\/ar\/quran\/2\?ayah=127$/);
});

test('the ruqyah keeps its book’s order, plays an ayah in the chosen recitation and counts what the book counts', async ({ page }) => {
  await page.route('**/*.mp3', (route) => route.abort());
  await page.goto('/ar/ruqyah');
  await expect(page.locator('tj-dua-books [data-book="qahtani"] li')).toHaveCount(19);
  await page.getByRole('searchbox').fill('السحر');
  await page.locator('tj-dua-books [data-book="qahtani"]').getByRole('link').first().click();
  await expect(page).toHaveURL(/\/ar\/ruqyah\/2$/);
  const chapter = page.locator('tj-book-chapter');
  await expect(chapter.locator('li h2').first()).toBeVisible();
  const counted = chapter.locator('li', { hasText: 'العدد في الكتاب' }).first();
  await expect(counted.locator('[aria-live]')).toHaveText('٧');
  await counted.getByRole('button', { name: 'المس للعدّ' }).click();
  await expect(counted.locator('[aria-live]')).toHaveText('٦');
  await chapter.getByRole('button', { name: /^تشغيل البقرة ٢٥٥/ }).click();
  await expect(page.getByRole('button', { name: 'اذهب إلى الآية' })).toBeVisible();
  // The book, its edition and the way to report a mistake are under every chapter.
  await expect(chapter).toContainText('مطبعة سفير');
  await expect(chapter.getByRole('link', { name: 'أبلغ عن خطأ' })).toHaveAttribute('href', /ruqyah/);
});

test('the 99 Names are found by a word or a number, and a Name opens its entry with its ayahs in the reader', async ({ page }) => {
  await page.goto('/ar');
  await page.locator('tj-home .directory').getByRole('link', { name: 'أسماء الله الحسنى' }).click();
  await expect(page).toHaveURL(/\/ar\/names$/);
  const names = page.locator('tj-names-books ol a');
  await expect(names).toHaveCount(99);
  // The rest of the book: the list, the introduction, fourteen studies and the fatwas.
  await expect(page.locator('tj-names-books ul li')).toHaveCount(17);
  await page.getByRole('searchbox').fill('الرحمن');
  await expect(names).toHaveCount(1);
  await page.getByRole('searchbox').fill('٩٩');
  await expect(names).toHaveCount(1);
  await page.getByRole('searchbox').fill('الرحمن');
  await names.first().click();
  const chapter = page.locator('tj-book-chapter');
  await expect(chapter.locator('h1')).toContainText(/الر/);
  await chapter.locator('ol[aria-label]').getByRole('link').first().click();
  await expect(page).toHaveURL(/\/ar\/quran\/\d+\?ayah=\d+$/);
});

test('the guide explains every working section and opens it', async ({ page }) => {
  await page.goto('/ar/settings');
  await page.locator('tj-settings').getByRole('link', { name: 'دليل الاستخدام' }).click();
  await expect(page).toHaveURL(/\/ar\/guide$/);
  await expect(page.locator('tj-guide article')).toHaveCount(45);
  // The steps call a button what the pages call it.
  await expect(page.locator('#f34')).toContainText('ثم معاني الكلمات: تظهر المعاني');
  await expect(page.locator('tj-guide')).not.toContainText('[');
  await page.locator('tj-guide nav').getByRole('link', { name: 'الحديث والكتب والعلوم' }).click();
  await expect(page).toHaveURL(/#know$/);
  await expect(page.locator('#know')).toBeInViewport();
  await page.locator('#f52').getByRole('link').click();
  await expect(page).toHaveURL(/\/ar\/dictionary$/);
});

test('the page «how the application works» opens from the guide and counts the content from the backend', async ({ page, request }) => {
  const reciters = (await (await request.get('http://localhost:8080/v1/reciters')).json()).data;
  await page.goto('/ar/guide');
  await expect(page.locator('#f26 tj-guide-picture svg')).toBeVisible();
  await page.locator('tj-guide').getByRole('link', { name: 'كيف يعمل التطبيق' }).first().click();
  await expect(page).toHaveURL(/\/ar\/how$/);
  await expect(page.locator('tj-how-flow')).toHaveCount(3);
  await expect(page.locator('tj-how dl > div').filter({ hasText: 'لغات الواجهة' })).toContainText('٢٢');
  // A new database has no reciters yet; then their number is left out, never shown as zero.
  const shown = reciters.length ? [`${new Intl.NumberFormat('ar-u-nu-arab').format(reciters.length)}`] : [];
  await expect(page.locator('tj-how dl > div').filter({ hasText: 'القرّاء' }).locator('dd')).toHaveText(shown);
  // Nothing is wider than the page.
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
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
  for (const row of await page.locator('tj-recitation > ul > li').allTextContents()) {
    expect(row).toMatch(/\S.*التلاوات: [٠-٩]+/);
  }
  await search.fill('قالون عن نافع حفص مرتل غير موجود');
  await expect(page.getByText('لا نتائج مطابقة')).toBeVisible();
});

test('a reciter opens his recitations in a window, and the one chosen is played above and from an ayah', async ({ page }) => {
  await page.goto('/ar/recitation');
  const rows = page.locator('tj-recitation > ul > li');
  await expect(rows.first()).toBeVisible();
  // The alphabetical order of Arabic, a space counting for nothing.
  const names = (await rows.locator('.design-name').allInnerTexts()).map((n) => n.trim());
  const order = new Intl.Collator('ar', { ignorePunctuation: true, numeric: true });
  expect(names).toEqual([...names].sort(order.compare));
  const husary = page.getByRole('button', { name: /محمود خليل الحصري/ });
  await husary.click();
  const window = page.getByRole('dialog', { name: 'محمود خليل الحصري' });
  await expect(window.getByRole('listitem').first()).toContainText('حفص عن عاصم');
  // Escape closes it and the keyboard goes back to the reciter.
  await page.keyboard.press('Escape');
  await expect(window).toHaveCount(0);
  await expect(husary).toBeFocused();
  await husary.click();
  await window.getByRole('button', { name: /معلّم/ }).first().click();
  await expect(window).toHaveCount(0);
  await expect(page.locator('tj-recitation section')).toContainText('محمود خليل الحصري · معلّم');
  await expect(page.locator('tj-recitation h1')).toBeInViewport();
  // The sheet of an ayah has the same choice, and another can be made there.
  await page.goto('/ar/quran/112');
  await page.locator('[data-ayah]').first().click();
  const reciter = page.locator('tj-ayah-actions').getByRole('button', { name: 'القارئ' });
  await expect(reciter).toContainText('محمود خليل الحصري · معلّم');
  await reciter.click();
  await page.locator('tj-ayah-actions').getByRole('combobox').fill('عبدالباسط مرتل');
  await page.getByRole('option').first().click();
  await expect(reciter).toContainText('عبدالباسط عبدالصمد');
  await page.goto('/ar/recitation');
  await expect(page.locator('tj-recitation section')).toContainText('عبدالباسط عبدالصمد');
});

test('an ayah is heard alone, to another ayah, to the end of its surah or on to the end of the mushaf', async ({ page }) => {
  await page.goto('/ar/quran/112');
  await page.locator('[data-ayah]').nth(1).click();
  const sheet = page.locator('tj-ayah-actions');
  const repeat = sheet.getByRole('button', { name: /التكرار/ });
  const from = sheet.getByRole('button', { name: 'من الآية' });
  const to = sheet.getByRole('button', { name: 'إلى الآية' });
  // Alone at first: nothing to choose but the repeating.
  await expect(sheet.getByRole('button', { name: 'هذه الآية فقط' })).toHaveAttribute('aria-pressed', 'true');
  await expect(repeat).toBeVisible();
  await expect(from).toHaveCount(0);
  // A range starts at the ayah pressed, and either end can be moved; its end is never before its start.
  await sheet.getByRole('button', { name: 'مقطع من الآيات' }).click();
  await expect(from).toContainText('٢');
  await expect(to).toContainText('٢');
  await from.click();
  await page.getByRole('option', { name: '٣', exact: true }).click();
  await expect(to).toContainText('٣');
  await to.click();
  await expect(page.getByRole('option')).toHaveText(['٣', '٤']);
  await page.getByRole('option', { name: '٤', exact: true }).click();
  await expect(to).toContainText('٤');
  await sheet.getByRole('button', { name: 'حتى آخر السورة' }).click();
  await expect(sheet).toContainText('الآيات ٢ – ٤');
  await sheet.getByRole('button', { name: /حتى آخر المصحف/ }).click();
  await expect(repeat).toHaveCount(0);
  await sheet.getByRole('button', { name: 'تشغيل' }).click();
  await expect(sheet).toHaveCount(0);
  await expect(page.locator('tj-player-bar')).toBeVisible();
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

test('the seven tracker days fit a phone and keep the same choices at desktop width', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/ar/tracker');
  const tracker = page.locator('tj-tracker');
  const days = tracker.locator('tbody tr');
  await expect(days).toHaveCount(7);
  await expect(tracker.getByRole('button')).toHaveCount(42);
  const first = days.first().getByRole('button').first();
  await expect(first).toContainText('الفجر');
  await first.press('Space');
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.reload();
  await expect(tracker.locator('thead')).toContainText('الفجر');
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await first.press('Enter');
  await expect(first).toHaveAttribute('aria-pressed', 'false');
});

test('prayer times are calculated for the visitor\'s place', async ({ page }) => {
  await page.goto('/ar/prayer');
  await page.getByRole('button', { name: 'استخدم موقعي' }).click();
  await expect(page.getByText('الفجر').first()).toBeVisible();
});

test('a hadith opens its explanation, each book apart, and the library leads to the commentaries', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/books');
  await page.locator('[data-shelf] a', { hasText: 'فتح الباري' }).click();
  await expect(page).toHaveURL(/\/ar\/hadith\/collections\/bukhari/);
  await page.goto('/ar/topics/tongue/13');
  const card = page.locator('[data-chapter] tj-hadith-card').first();
  const button = card.locator('tj-hadith-explanations button').first();
  await expect(button).toHaveAttribute('aria-expanded', 'false');
  await button.click();
  const books = card.locator('tj-hadith-explanations section');
  await expect(books).toHaveCount(2);
  await expect(books.nth(1).locator('h3')).toContainText('النووي');
  await expect(books.nth(1).locator('.place').first()).toContainText('الجزء ١٦');
  await button.click();
  await expect(books).toHaveCount(0);
});

test('the ayahs keep the Quran font, the books are read in Amiri, the interface in naskh', { tag: '@content' }, async ({ page }) => {
  const face = (selector: string) => page.locator(selector).first().evaluate((el) => getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, ''));
  for (const lang of ['ar', 'en', 'ur']) {
    await page.goto(`/${lang}/quran/2`);
    await expect(page.locator('p.text-justify.font-quran')).toBeVisible();
    expect(await page.locator('.font-quran').evaluateAll((all) => [...new Set(all.map((el) => getComputedStyle(el).fontFamily.split(',')[0].replace(/["']/g, '')))])).toEqual(['Amiri Quran']);
    await page.goto(`/${lang}/topics/tongue/13`);
    await expect(page.locator('tj-topic-passage .quran-text').first()).toBeVisible();
    expect(await face('tj-topic-passage .quran-text')).toBe('Amiri Quran');
    expect(await face('tj-hadith-card article[lang=ar] .reading')).toBe('Amiri');
    expect(await face('tj-topic-passage summary')).toBe('Noto Naskh Arabic');
  }
  await page.goto('/ar/settings');
  expect(await face('body')).toBe('Noto Naskh Arabic');
});

test('an empty hadith chapter is not offered, and says so when opened by its address', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/hadith?category=415');
  await expect(page.locator('tj-hadith-categories .design-row').first()).toBeVisible();
  await expect(page.locator('a[href*="category=721"]')).toHaveCount(0);
  await page.goto('/ar/hadith?category=721');
  await expect(page.locator('tj-hadith-categories [role="status"]')).toBeVisible();
});

test('the hadiths are searched in every book at once, in one book and among the topics', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/hadith');
  const books = page.locator('tj-hadith-books a');
  await expect(books.first()).toContainText('البخاري');
  await page.getByRole('searchbox').first().fill('صيام رمضان');
  await page.getByRole('searchbox').first().press('Enter');
  await expect(page).toHaveURL(/\/ar\/hadith\?q=/);
  await expect(page.locator('tj-hadith-card').first()).toBeVisible();
  await expect(page.locator('tj-hadith-card mark.found').first()).toBeVisible();
  // One book: its own search, by the hadith's number.
  await page.goto('/ar/hadith/collections/muslim?q=%D9%A1');
  await expect(page.locator('tj-hadith-card').first()).toContainText('صحيح مسلم');
  await page.goto('/ar/hadith?q=%D8%B5%D9%8A%D8%A7%D9%85&show=topics');
  await expect(page.locator('tj-hadith-results a[href*="/hadith/"]').first()).toBeVisible();
});

test('the books of hadith of their own editions stand beside the others: read, searched, with their licence', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/hadith');
  await expect(page.locator('tj-hadith-books')).toContainText('OpenITI');
  await page.locator('tj-hadith-books a[href$="/hadith/collections/sunan-darimi"]').click();
  await expect(page.locator('tj-hadith-source')).toContainText('OpenITI');
  // The introduction has no number of its own: its address is 0.
  await page.goto('/ar/hadith/collections/sunan-darimi/0');
  const card = page.locator('tj-hadith-card').first();
  await expect(card.locator('tj-book-text')).toBeVisible();
  await expect(card.locator('a[href^="https://shamela.ws/"]')).toBeVisible();
  // Searched alone, by a hadith's number.
  await page.goto('/ar/hadith/collections/muwatta-yahya?q=%D9%A1');
  await expect(page.locator('tj-hadith-card').first()).toBeVisible();
  await expect(page.locator('tj-hadith-results')).toContainText('OpenITI');
});

test('the Names of Allah are also listed as two books of hadith have them, one or all together', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/names');
  await page.getByRole('button', { name: 'جامع الترمذي' }).click();
  await expect(page).toHaveURL(/list=tirmidhi/);
  await expect(page.locator('tj-name-lists ul').first().locator('li')).toHaveCount(99);
  // The hadith itself is under its list, with its grade.
  await expect(page.locator('tj-name-lists tj-hadith-card').first()).toContainText('ضعيف');
  await page.getByRole('button', { name: 'كل الكتب' }).click();
  await expect(page.locator('tj-name-lists section')).toHaveCount(2);
  await page.getByRole('searchbox').fill('الصبور');
  await expect(page.locator('tj-name-lists section').first().locator('ul li')).toHaveCount(1);
});

test('the Names of Allah are explained by three books, each in its own order, one or all together', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/names');
  await page.getByRole('button', { name: 'شأن الدعاء' }).click();
  await expect(page).toHaveURL(/list=khattabi/);
  const names = page.locator('tj-names-books ol a');
  await expect(names).toHaveCount(100);
  await expect(page.locator('tj-names-books')).toContainText('CC BY-NC-SA 4.0');
  // A Name opens in the book chosen, and so do the pages after it and the way back.
  await names.nth(4).click();
  const chapter = page.locator('tj-book-chapter');
  await expect(chapter.locator('h1')).toHaveText('القدوس');
  await expect(chapter).toContainText('الخطابي');
  await chapter.getByRole('link', { name: 'الباب التالي' }).click();
  await expect(chapter.locator('h1')).toHaveText('السلام');
  await expect(page).toHaveURL(/list=khattabi/);
  await page.goto('/ar/names?list=all');
  await expect(page.locator('tj-names-books > ol')).toHaveCount(3);
  await page.getByRole('searchbox').fill('القدوس');
  await expect(names).toHaveCount(3);
});

test('the adhkar are searched by a word in their texts, and the search stays on the way back', async ({ page }) => {
  await page.goto('/ar/adhkar');
  await page.getByRole('searchbox').fill('النشور');
  await expect(page).toHaveURL(/q=/);
  const found = page.locator('[data-found] > li');
  await expect(found.first().locator('.found').first()).toBeVisible();
  await found.first().getByRole('link').first().click();
  await expect(page.locator('tj-adhkar-chapter h1')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('searchbox')).toHaveValue('النشور');
  await expect(found.first()).toBeVisible();
});

test('the adhkar are read from two books, one or both, the second under its parts', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/adhkar');
  await page.getByRole('button', { name: 'النووي' }).click();
  await expect(page).toHaveURL(/list=nawawi/);
  const book = page.locator('[data-book="nawawi"]');
  await expect(book.locator('details')).toHaveCount(23);
  await expect(page.locator('tj-adhkar-index')).toContainText('CC BY-NC-SA 4.0');
  // A part opens; its chapter is of the book chosen, and so are the pages after it and the way back.
  await book.locator('summary', { hasText: 'كتاب أذكار الصيام' }).click();
  await book.locator('details[open] a').first().click();
  const chapter = page.locator('tj-book-chapter');
  await expect(chapter).toContainText('كتاب أذكار الصيام');
  await expect(chapter).toContainText('النووي');
  await chapter.getByRole('link', { name: 'الباب التالي' }).click();
  await expect(page).toHaveURL(/list=nawawi/);
  await chapter.getByRole('link', { name: 'كل الأبواب' }).click();
  await expect(book.locator('details')).toHaveCount(23);
  // One search in both books.
  await page.getByRole('button', { name: 'كل الكتب' }).click();
  await page.getByRole('searchbox').fill('سبحان الله وبحمده');
  await expect(page.getByRole('button', { name: /النووي.*\([٠-٩]+\)/ })).toBeVisible();
  await expect(page.locator('[data-found]')).toContainText('حصن المسلم');
  await page.getByRole('button', { name: 'نتائج أخرى' }).click();
  await expect(page.locator('[data-found] a[href*="list=nawawi"]').first()).toBeVisible();
  // The same address without the book's name is a chapter of «حصن المسلم».
  await page.goto('/ar/adhkar/57');
  await expect(page.locator('tj-adhkar-chapter h1')).toBeVisible();
});

test('the ruqyah is read from two books, one or both, and searched in their texts', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/ruqyah');
  await page.getByRole('button', { name: 'الطب النبوي' }).click();
  await expect(page).toHaveURL(/list=tibb/);
  const book = page.locator('[data-book="tibb"]');
  await expect(book.locator('details').first()).toBeVisible();
  await expect(page.locator('tj-dua-books')).toContainText('CC BY-NC-SA 4.0');
  // Its chapter keeps the book chosen, and so does the way back.
  await book.locator('summary').first().click();
  await book.locator('details[open] a').first().click();
  const chapter = page.locator('tj-book-chapter');
  await expect(chapter).toContainText('ابن قيم الجوزية');
  await chapter.getByRole('link', { name: 'كل الأبواب' }).click();
  await expect(page).toHaveURL(/list=tibb/);
  // One search in both books: a text found opens its chapter in its book.
  await page.getByRole('button', { name: 'كل الكتب' }).click();
  await page.getByRole('searchbox').fill('العسل');
  await expect(page.getByRole('button', { name: /الطب النبوي.*\([٠-٩]+\)/ })).toBeVisible();
  await page.locator('[data-found] a[href*="list=tibb"]').first().click();
  await expect(chapter).toContainText('ابن قيم الجوزية');
});

test('the adhkar are read in Ibn Taymiyyah’s book too, each text in its card', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/adhkar');
  await page.getByRole('button', { name: 'الكلم الطيب — ابن تيمية', exact: true }).click();
  await expect(page).toHaveURL(/list=kalim/);
  const book = page.locator('[data-book="kalim"]');
  await expect(book.locator('li')).toHaveCount(63);
  await book.getByRole('link').nth(1).click();
  const chapter = page.locator('tj-book-chapter');
  await expect(chapter).toContainText('ابن تيمية');
  await expect(chapter.locator('li[data-print-card]').first()).toBeVisible();
  await chapter.getByRole('link', { name: 'الباب التالي' }).click();
  await expect(page).toHaveURL(/adhkar\/3\?list=kalim/);
  await expect(chapter).toContainText('ابن تيمية');
});

test('the unnumbered opening of Wabil is readable and its next chapter keeps the selected book', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/adhkar');
  await page.getByRole('button', { name: 'الوابل الصيب من الكلم الطيب — ابن قيم الجوزية', exact: true }).click();
  await expect(page).toHaveURL(/list=wabil/);
  const book = page.locator('[data-book="wabil"]');
  await expect(book.locator('li')).toHaveCount(160);
  await book.getByRole('link').first().click();
  const chapter = page.locator('tj-book-chapter');
  await expect(chapter).toContainText('ابن قيم الجوزية');
  await expect(chapter.locator('tj-book-text').first()).toBeVisible();
  await chapter.getByRole('link', { name: 'الباب التالي' }).click();
  await expect(page).toHaveURL(/adhkar\/2\?list=wabil/);
});

for (const { list, author, chapters } of [
  { list: 'yawm', author: 'النسائي', chapters: 380 },
  { list: 'sunni', author: 'ابن السني', chapters: 700 },
]) {
  test(`the adhkar are read in «عمل اليوم والليلة» of ${author} too, in the order of its chapters`, { tag: '@content' }, async ({ page }) => {
    await page.goto('/ar/adhkar');
    // Two books have this title: the author tells them apart.
    await page.getByRole('button', { name: `عمل اليوم والليلة — ${author}` }).click();
    await expect(page).toHaveURL(new RegExp(`list=${list}`));
    const book = page.locator(`[data-book="${list}"]`);
    await expect(page.getByText(`«عمل اليوم والليلة» — ${author}`, { exact: true })).toBeVisible();
    await expect(book.locator('li')).toHaveCount(chapters);
    await book.getByRole('link').first().click();
    const chapter = page.locator('tj-book-chapter');
    await expect(chapter).toContainText(author);
    await expect(chapter.locator('li[data-print-card]').first()).toBeVisible();
    await chapter.getByRole('link', { name: 'الباب التالي' }).click();
    await expect(page).toHaveURL(new RegExp(`adhkar/2\\?list=${list}`));
  });
}

test('the duas are read from their books, one or all, and searched in their texts', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/duas');
  await page.getByRole('button', { name: 'الدعوات الكبير' }).click();
  await expect(page).toHaveURL(/list=bayhaqi/);
  const book = page.locator('[data-book="bayhaqi"]');
  await expect(book.locator('details')).toHaveCount(2);
  await expect(page.locator('tj-dua-books')).toContainText('CC BY-NC-SA 4.0');
  await book.locator('summary').first().click();
  await book.locator('details[open] a').nth(1).click();
  const chapter = page.locator('tj-book-chapter');
  await expect(chapter).toContainText('البيهقي');
  await expect(chapter.locator('li[data-print-card]').first()).toBeVisible();
  await chapter.getByRole('link', { name: 'كل الأبواب' }).click();
  await expect(page).toHaveURL(/list=bayhaqi/);
  // One search in both books: a text found opens its chapter in its book.
  await page.getByRole('button', { name: 'كل الكتب' }).click();
  await page.getByRole('searchbox').fill('الهم والحزن');
  await expect(page.getByRole('button', { name: /الدعوات الكبير.*\([٠-٩]+\)/ })).toBeVisible();
  await page.locator('[data-found] a[href*="list=bayhaqi"]').first().click();
  await expect(chapter).toContainText('البيهقي');
});

test('al-Tabarani’s book of duas opens with his preface, and its hadiths keep their numbers', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/duas');
  await page.getByRole('button', { name: 'الدعاء — الطبراني', exact: true }).click();
  await expect(page).toHaveURL(/list=tabarani/);
  const book = page.locator('[data-book="tabarani"]');
  await expect(book.locator('li')).toHaveCount(346);
  await book.getByRole('link').first().click();
  const chapter = page.locator('tj-book-chapter');
  await expect(chapter).toContainText('الطبراني');
  await expect(chapter.locator('tj-book-text').first()).toBeVisible();
  await chapter.getByRole('link', { name: 'الباب التالي' }).click();
  await expect(page).toHaveURL(/duas\/2\?list=tabarani/);
  await expect(chapter.locator('li[data-print-card]').first()).toContainText('١');
});

test('the virtues are read and searched in five sources, one or all', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/virtues');
  const book = page.locator('[data-book="ibnkathir"]');
  await expect(book.locator('li')).toHaveCount(31);
  await expect(page.locator('[data-book="nasai"] li')).toHaveCount(62);
  await expect(page.locator('[data-book="tibyan"] li')).toHaveCount(122);
  await expect(page.locator('#hisn > ul > li').first()).toBeVisible();
  await page.getByRole('searchbox').fill('البقرة');
  await expect(page.locator('[data-found-hadiths] li a').first()).toBeVisible();
  // The texts of the books are one list, each with its book and its author.
  await expect(page.locator('[data-found]')).toHaveCount(1);
  await expect(page.locator('[data-found] > li').first()).toContainText('فضائل القرآن — ابن كثير');
  await expect(page.getByRole('button', { name: /فضائل القرآن.*النسائي.*\([٠-٩]+\)/ })).toBeVisible();
  // One source: only its texts, and the search stays.
  await page.getByRole('button', { name: /فضائل القرآن.*ابن كثير/ }).click();
  await expect(page).toHaveURL(/list=ibnkathir/);
  await expect(page.locator('#hisn')).toHaveCount(0);
  await expect(page.locator('[data-found-hadiths]')).toHaveCount(0);
  await page.locator('[data-found] a[href*="list=ibnkathir"]').first().click();
  await expect(page).toHaveURL(/\/ar\/virtues\/\d+/);
  await expect(page.locator('tj-book-chapter')).toContainText('ابن كثير');
  await page.locator('tj-book-chapter').getByRole('link', { name: 'كل الأبواب' }).click();
  await expect(book.locator('li')).toHaveCount(31);
  // The other book of the same title: each hadith in its card, with the book's number.
  await page.goto('/ar/virtues/1?list=nasai');
  await expect(page.locator('tj-book-chapter')).toContainText('النسائي');
  await expect(page.locator('tj-book-chapter li[data-print-card]')).toHaveCount(8);
  // Al-Nawawi's book: its chapters under their parts, and prose without cards.
  await page.goto('/ar/virtues?list=tibyan');
  await expect(page.locator('[data-book="tibyan"]')).toContainText('الباب العاشر');
  await page.locator('[data-book="tibyan"] summary').first().click();
  await page.locator('[data-book="tibyan"] li a').nth(1).click();
  await expect(page).toHaveURL(/virtues\/2\?list=tibyan/);
  await expect(page.locator('tj-book-chapter')).toContainText('النووي');
  await expect(page.locator('tj-book-chapter li[data-print-card]')).toHaveCount(0);
});

test('the books of the scholars: chosen, read, searched, and reached from the station of a subject', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/books');
  // Fifteen shelves: the tafsirs, the collections of hadith, and the books read by chapters.
  await expect(page.locator('[data-shelf]')).toHaveCount(15);
  await expect(page.locator('[data-shelf] a[href*="/books?list="]')).toHaveCount(53);
  await expect(page.locator('[data-shelf] a[href*="tafsir="]')).toHaveCount(7);
  await expect(page.locator('[data-begun]')).toHaveCount(0);
  await page.locator('[data-shelf] a[href*="list=tadhkira"]').click();
  await expect(page.locator('[data-book="tadhkira"] li')).toHaveCount(296);
  await page.getByRole('searchbox').fill('الصراط');
  await expect(page.locator('[data-found] > li').first()).toBeVisible();
  // The search stays on the shelves: only the books that answer, then the texts, each with its book.
  await page.getByRole('link', { name: 'كل الكتب' }).click();
  await expect(page).toHaveURL(/books\?q=/);
  await expect(page.locator('[data-shelf] a[href*="list=bath"]')).toContainText('المواضع');
  await expect(page.locator('[data-shelf] a[href*="list=zajjaj"]')).toHaveCount(0);
  await expect(page.locator('[data-found] > li').first()).toBeVisible();
  // A station ends with the chapters of these books, by the years their authors died in; one opens in its book.
  await page.goto('/ar/topics/fire/1');
  const scholars = page.locator('[data-scholars]');
  await expect(scholars.locator('h3')).toHaveText([/البيهقي/, /القرطبي/, /ابن رجب/]);
  await scholars.locator('a').last().click();
  await expect(page).toHaveURL(/\/ar\/books\/17\?list=takhwif/);
  await expect(page.locator('tj-book-chapter')).toContainText('ابن رجب');
  await expect(page.locator('tj-book-chapter li[data-print-card]')).toHaveCount(0);
});

test('a book is continued where the visitor stopped, also one of another section', { tag: '@content' }, async ({ page }) => {
  await page.goto('/ar/books?list=nawawi');
  await page.locator('[data-book="nawawi"] a').nth(20).click();
  await expect(page).toHaveURL(/\/ar\/adhkar\/\d+\?list=nawawi/);
  await page.goto('/ar/books/17?list=takhwif');
  const third = page.locator('[data-item]').nth(3);
  await third.evaluate((el) => el.scrollIntoView({ block: 'start' }));
  const place = await third.getAttribute('data-item');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('tajweed.books') ?? '{}').TAKHWIF_NAR?.item)).toBe(Number(place));
  await page.goto('/ar/books');
  await expect(page.locator('[data-begun] li')).toHaveCount(2);
  await page.locator('[data-begun] a').first().click();
  await expect(page).toHaveURL(new RegExp(`/ar/books/17\\?list=takhwif&at=${place}$`));
  await expect(page.locator(`[data-item="${place}"]`)).toBeInViewport();
});

test('the reciter of the memorisation is chosen on its page and kept', async ({ page }) => {
  await page.goto('/ar/hifz');
  const reciter = page.getByRole('button', { name: 'القارئ' });
  await reciter.click();
  await page.locator('tj-select').getByRole('combobox').fill('الحصري');
  const option = page.getByRole('option', { name: /الحصري/ }).first();
  const name = (await option.innerText()).trim();
  await option.click();
  await expect(reciter).toContainText(name);
  await page.reload();
  await expect(page.getByRole('button', { name: 'القارئ' })).toContainText(name);
});

test('the Hijri date is written with the names of Hausa, Pashto and Uzbek, which the browser lacks', async ({ page }) => {
  for (const [lang, year] of [['ha', / AH$/], ['ps', /^[^A-Za-z0-9]+$/], ['uz', / hijriy$/]] as const) {
    await page.goto(`/${lang}/hijri`);
    await expect(page.locator('tj-hijri section p').first()).toHaveText(year);
    await expect(page.locator('tj-hijri .grid')).not.toContainText(/M\d\d|Mon|Dec/);
  }
});

test('the seek bar is plain first, then the wave of the recording, and a press on it goes there', async ({ page }) => {
  // Two minutes of silence stand in for mp3quran's file, and the answers of the backend for its reading.
  const wav = Buffer.alloc(44 + 8000 * 120, 128);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write('WAVEfmt ', 8);
  [16, 0x0001_0001, 8000, 8000, 0x0008_0001].forEach((n, i) => wav.writeUInt32LE(n, 16 + 4 * i));
  wav.write('data', 36);
  wav.writeUInt32LE(8000 * 120, 40);
  await page.route('**/*.mp3', (route) => {
    // Parts of the file, as mp3quran gives them: without them Chrome cannot go to a moment.
    const from = Number(/bytes=(\d+)/.exec(route.request().headers()['range'] ?? '')?.[1] ?? 0);
    return route.fulfill({
      status: 206,
      contentType: 'audio/wav',
      headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${wav.length - 1}/${wav.length}` },
      body: wav.subarray(from),
    });
  });
  let asked = 0;
  const peaks = Buffer.from(Array.from({ length: 1200 }, (_, i) => (i < 600 ? 20 : 200))).toString('base64');
  await page.route('**/waveform', (route) =>
    route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: { success: true, code: 'OK', message: '', data: asked++ ? { status: 'READY', durationMs: 120000, stepMs: 100, peaks } : { status: 'COMPUTING' } },
    }),
  );
  await page.goto('/ar/recitation');
  await page.getByRole('button', { name: 'تشغيل', exact: true }).click();
  const bar = page.getByRole('slider', { name: 'موضع التلاوة' });
  await expect(bar).toHaveAttribute('aria-valuemax', '120');
  const heights = async (): Promise<number> => new Set((await bar.locator('.rest').getAttribute('d'))?.match(/v[\d.]+/g)).size;
  expect(await heights()).toBe(1);
  await expect.poll(heights).toBeGreaterThan(1);
  const box = (await bar.boundingBox())!;
  // The bar runs from the right in Arabic: a quarter from the left is three quarters of the recording.
  await bar.click({ position: { x: box.width / 4, y: 20 } });
  await expect.poll(async () => Number(await bar.getAttribute('aria-valuenow'))).toBeGreaterThanOrEqual(89);
  await bar.press('Home');
  await expect.poll(async () => Number(await bar.getAttribute('aria-valuenow'))).toBeLessThan(10);
  // From the reciters' page to the ayah being recited, and again after the reader has scrolled away from it.
  const button = page.getByRole('button', { name: 'اذهب إلى الآية' });
  await button.click();
  await expect(page).toHaveURL(/\/ar\/quran\/page\/\d+$/);
  const recited = page.locator('[data-ayah][style*="secondsoft"]').first();
  await expect(recited).toBeInViewport();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await button.click();
  await expect(recited).toBeInViewport();
});

/**
 * Reads pages as the server alone sends them, before any script runs, and expects their content in place of «loading».
 *
 * @param request the test's own requests, without a browser
 * @param pages each page's address and a CSS class or a text that only its content brings
 */
async function sentWhole(request: APIRequestContext, pages: Record<string, string>): Promise<void> {
  for (const [path, content] of Object.entries(pages)) {
    const html = (await (await request.get(path)).text()).replace(/<script[\s\S]*?<\/script>/g, '');
    expect(html, path).not.toContain('جارٍ التحميل');
    expect(html, path).toContain(content);
  }
}

test('the server sends the pages with their content, and the browser asks for nothing again', async ({ page, request }) => {
  await sentWhole(request, { '/ar/quran/2': 'data-ayah="286"', '/ar/quran/page/300': 'data-ayah', '/ar/adhkar': '/ar/adhkar/27', '/ar/duas': '/ar/duas/5', '/ar/radio': 'name="radio"' });
  const asked: string[] = [];
  page.on('request', (r) => {
    if (r.url().includes('/v1/')) {
      asked.push(r.url());
    }
  });
  await page.goto('/ar/quran/2');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('[data-ayah="286"]').first()).toBeAttached();
  expect(asked).toEqual([]);
});

test('a search sent before the application has started is kept, and answered when it starts', async ({ page }) => {
  await page.route('**/main*.js', async (route) => {
    await new Promise((done) => setTimeout(done, 3000));
    await route.continue();
  });
  await page.goto('/ar/search', { waitUntil: 'commit' });
  const box = page.getByRole('searchbox').first();
  await box.fill('الرحمن');
  await box.press('Enter');
  await expect(page).toHaveURL(/\/ar\/search\?q=/);
  await expect(box).toHaveValue('الرحمن');
});

test('the server sends the books with their content', { tag: '@content' }, async ({ request }) => {
  await sentWhole(request, {
    '/ar/hadith': '/ar/hadith/',
    '/ar/hadith/collections/bukhari/1': '<article',
    '/ar/virtues/3': 'lang="ar"',
    '/ar/ruqyah/9?list=tibb': 'lang="ar"',
    '/ar/names/3': 'lang="ar"',
    '/ar/dictionary/lisan/100': 'lang="ar"',
  });
});
