import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests against an already running UI and API (no webServer: the
 * evaluator starts both servers itself).
 *
 * - UI target: UI_BASE_URL, then BASE_URL (default http://127.0.0.1:5173)
 * - API target for setup/assertions: API_BASE_URL (see tests/e2e/support/env.ts)
 * - Credentials: EVAL_{ADMIN,AUDITOR,TECHNICIAN}_{USERNAME,PASSWORD}
 *
 * One worker: every test shares one real warehouse, so tests run serially and
 * each one picks free locations and unique pallet numbers at runtime.
 */
const baseURL = process.env.UI_BASE_URL || process.env.BASE_URL || 'http://127.0.0.1:5173';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 60_000,
  // Generous default: the evaluator runs the Vite dev server, where a cold page load in a new
  // browser context plus an Argon2 sign-in can take several seconds on a busy machine.
  // Time-critical checks (the 5 s sync requirement) pass their own explicit timeout.
  expect: { timeout: 15_000 },
  reporter: [
    ['list'],
    ['json', { outputFile: process.env.PLAYWRIGHT_JSON_OUTPUT_FILE || 'test-results/e2e-results.json' }],
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
  ],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    {
      name: 'desktop-chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 860 } },
      dependencies: ['setup'],
      testIgnore: /mobile\.spec\.ts/,
    },
    {
      name: 'mobile-chromium',
      use: { ...devices['Pixel 7'] },
      dependencies: ['setup'],
      testMatch: /mobile\.spec\.ts/,
    },
  ],
});
