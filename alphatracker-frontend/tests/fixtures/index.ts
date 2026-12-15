import { test as base, expect } from '@playwright/test';
import { ApiClient, type TestUser } from './api-client';
import { AuthPage } from '../pages/AuthPage';
import { DashboardPage } from '../pages/DashboardPage';

/**
 * Teaching note: a fixture is a piece of setup/teardown that Playwright injects into a test by name.
 * Everything before `await use(...)` is setup; everything after is cleanup, and it runs even if the test fails.
 */
interface Fixtures {
  /** Backend helper for arranging data. */
  api: ApiClient;
  /** A brand-new user registered through the API. Trades are deleted again after the test. */
  user: TestUser;
  /** The dashboard, already signed in as `user`. Use for tests that need their own clean data. */
  dashboard: DashboardPage;
  authPage: AuthPage;
}

export const test = base.extend<Fixtures>({
  api: async ({}, use) => {
    const api = await ApiClient.create();
    await use(api);
    await api.dispose();
  },

  user: async ({ api }, use) => {
    const user = await api.registerUser();
    await use(user);
    await api.deleteAllTrades(user.token); // cleanup: leave nothing behind
  },

  dashboard: async ({ page, user }, use) => {
    // The app keeps its JWT in localStorage['token'] (see AuthContext), so seeding it signs us in
    // without driving the login form. The UI login itself is covered by its own tests.
    await page.addInitScript((token) => window.localStorage.setItem('token', token), user.token);
    await use(new DashboardPage(page));
  },

  authPage: async ({ page }, use) => {
    await use(new AuthPage(page));
  },
});

export { expect };
