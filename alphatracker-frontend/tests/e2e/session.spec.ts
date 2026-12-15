import { test, expect } from '../fixtures';
import { DashboardPage } from '../pages/DashboardPage';

// No `test.use` here: this file runs with the saved login from auth.setup.ts (storageState).
test('a saved session opens the dashboard directly, and Sign Out returns to login', async ({ page }) => {
  const dashboard = new DashboardPage(page);
  await dashboard.goto();
  await expect(dashboard.signOutButton).toBeVisible(); // no login form was needed

  await dashboard.signOutButton.click();

  await expect(page).toHaveURL(/\/login/);
  await page.goto('/dashboard'); // and the session is really gone
  await expect(page).toHaveURL(/\/login/);
});
