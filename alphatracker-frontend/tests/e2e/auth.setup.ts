import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { test as setup, expect } from '../fixtures';
import { AUTH_FILE } from '../fixtures/paths';

/**
 * Teaching note: a "setup project" runs once before the browser projects. It signs in through the real
 * login form, then saves the browser's localStorage (where this app keeps its JWT) to a file. Every
 * UI test starts already signed in as this user, without paying the login cost again (`storageState`).
 *
 * This shared user is only used by tests that don't create data (sign-out, assistant). Tests that
 * need a clean slate create their own user via the `user` fixture.
 */
setup('sign in once and save the session', async ({ api, authPage, page }) => {
  const user = await api.registerUser({ firstName: 'Shared', lastName: 'Session' });

  await authPage.goto();
  await authPage.signIn(user.email, user.password);
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole('button', { name: 'Sign Out' })).toBeVisible();

  mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
  await page.context().storageState({ path: AUTH_FILE });
});
