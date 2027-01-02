import { Page, test as base } from '@playwright/test';

/**
 * Makes a page ready for the visitor's hand. The server's page has its content before the application has started, so a
 * test would otherwise press a key that nothing listens to yet (a click is kept by Angular, a key on an ayah is not). An
 * address opened with options of its own (`waitUntil`) is left as it is: that test is about the time before the start.
 *
 * @param page the page
 * @returns the same page
 */
export function ready(page: Page): Page {
  const goto = page.goto.bind(page);
  page.goto = async (url, options): ReturnType<typeof goto> => {
    const response = await goto(url, options);
    if (!options) {
      // Angular takes these marks off when it has started and answered what was pressed before.
      await page.waitForFunction(() => !document.querySelector('[jsaction]'));
    }
    return response;
  };
  return page;
}

/** A test whose page is {@link ready}. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await use(ready(page));
  },
});
