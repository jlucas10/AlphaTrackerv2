import os from 'node:os';
import path from 'node:path';
import { defineConfig, devices } from '@playwright/test';
import { API_URL, AUTH_FILE, FRONTEND_URL } from './tests/fixtures/paths';

/**
 * Teaching note: this file is the "control panel" for the whole suite.
 *  - `projects` decide WHAT runs WHERE (browsers, API-only, login setup).
 *  - `webServer` makes Playwright boot the app itself, so `npm run test:e2e` works on a clean checkout.
 *  - `use` holds defaults shared by every test (baseURL, trace, screenshots).
 */
const CI = !!process.env.CI;


// A throwaway Postgres database, so tests never touch your real `alphatracker` data.
const dbUser = process.env.E2E_DB_USER ?? os.userInfo().username;
const dbPassword = process.env.E2E_DB_PASSWORD ?? 'password';
const dbName = process.env.E2E_DB_NAME ?? 'alphatracker_e2e';
const dbHost = process.env.E2E_DB_HOST ?? 'localhost';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true, // tests are independent (each makes its own user), so they can run in parallel
  forbidOnly: CI, // fail the CI build if someone leaves a test.only behind
  retries: CI ? 2 : 0, // retry only in CI, so flaky tests are visible locally
  workers: CI ? 2 : undefined,
  reporter: [['html', { open: 'never' }], ['list']],

  use: {
    baseURL: FRONTEND_URL,
    trace: 'on-first-retry', // a full time-travel recording, captured only when a retry happens
    screenshot: 'only-on-failure',
  },

  projects: [
    // 1. Logs in once and saves the browser's localStorage to disk (storageState).
    { name: 'setup', testMatch: /.*\.setup\.ts/ },

    // 2. API tests: no browser at all, just HTTP. Runs once, not once per browser.
    {
      name: 'api',
      testMatch: 'api/**/*.spec.ts',
      use: { baseURL: `${API_URL}/` }, 
    },

    // 3. UI tests in all three engines. Each reuses the saved login and waits for `setup` first.
    ...(
      [
        ['chromium', devices['Desktop Chrome']],
        ['firefox', devices['Desktop Firefox']],
      ] as const
    ).map(([name, device]) => ({
      name,
      testMatch: 'e2e/**/*.spec.ts',
      use: { ...device, storageState: AUTH_FILE },
      dependencies: ['setup'],
    })),
  ],

  // Playwright starts both servers and waits until they answer. Locally it reuses ones you already
  // have running; in CI it always starts fresh.
  webServer: [
    {
      command: './mvnw -q spring-boot:run',
      cwd: '..',
      // /users/me needs a token, so a 403 here means "up and rejecting anonymous callers" = ready.
      url: `${API_URL}/users/me`,
      reuseExistingServer: !CI,
      timeout: 240_000,
      env: {
        DATABASE_URL: `jdbc:postgresql://${dbHost}:5432/${dbName}`,
        DATABASE_USERNAME: dbUser,
        DATABASE_PASSWORD: dbPassword,
        DEMO_RATE_LIMIT_PER_HOUR: '10000',
        STORAGE_LOCAL_BASE_PATH: path.join(os.tmpdir(), 'alphatracker-e2e-storage'),
      },
    },
    {
      command: 'npm run dev -- --port 5173 --strictPort',
      url: FRONTEND_URL,
      reuseExistingServer: !CI,
      timeout: 60_000,
    },
  ],
});
