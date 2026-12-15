import { test, expect } from '../fixtures';
import { mockApi } from '../fixtures/mocks';
import { DashboardPage } from '../pages/DashboardPage';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('demo mode', () => {
  // READ-ONLY on purpose: the demo account is shared by everyone and reset nightly, so tests never write to it.
  test('"Try the demo" opens a seeded, clearly-labelled demo dashboard', async ({ authPage, page }) => {
    // Built by hand (not the `dashboard` fixture) because that fixture signs in as a throwaway user.
    const dashboard = new DashboardPage(page);
    await authPage.goto();
    await authPage.demoLink.click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('note')).toContainText("You're viewing a demo account");
    await expect(dashboard.tradeRows().first()).toBeVisible(); // seeded data is present
    await expect(dashboard.emptyState).toBeHidden();
  });

  test('when the demo is unavailable (HTTP 503) the user can go back to sign in', async ({ authPage, page }) => {
    await mockApi(page, '**/auth/demo', { status: 503, body: {} }, 'POST');

    await authPage.goto();
    await authPage.demoLink.click();

    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Back to sign in' })).toBeVisible();
  });
});
