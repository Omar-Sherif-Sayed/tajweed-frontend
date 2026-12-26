import { defineConfig } from '@playwright/test';

/**
 * End-to-end tests (the review of 2026-12-01): the main paths of the web tried in a real Chrome against a running site
 * — by default the local one (`npm start` with the backend on 8080); `E2E_BASE_URL` points them elsewhere. They use the
 * Chrome installed on the machine (`channel: 'chrome'`), so no browser is downloaded. Run: `npm run e2e`.
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  timeout: 90_000,
  expect: { timeout: 20_000 },
  retries: 0,
  // On GitHub a failure is written on the run's page too, where it is read without signing in.
  reporter: process.env['CI'] ? [['list'], ['github']] : 'list',
  use: {
    baseURL: process.env['E2E_BASE_URL'] ?? 'http://localhost:4201',
    channel: 'chrome',
    locale: 'ar',
    geolocation: { latitude: 21.4225, longitude: 39.8262 },
    permissions: ['geolocation'],
    trace: 'retain-on-failure',
  },
});
