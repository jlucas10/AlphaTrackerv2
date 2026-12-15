import { test, expect } from '../fixtures';
import { uniqueEmail } from '../fixtures/api-client';
import { mockApi } from '../fixtures/mocks';

// These tests are about being signed OUT, so drop the shared session the project config applies.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('authentication', () => {
  test('a new user can register and lands on an empty dashboard', async ({ authPage, page }) => {
    await authPage.goto();
    await authPage.register('Ada', 'Lovelace', uniqueEmail('ui-register'), 'Passw0rd!test');

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('button', { name: 'Sign Out' })).toBeVisible();
  });

  test('an existing user can sign in with valid credentials', async ({ authPage, user, page }) => {
    await authPage.goto();
    await authPage.signIn(user.email, user.password);

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole('button', { name: 'Sign Out' })).toBeVisible();
  });

  test('a wrong password shows an error and keeps the user signed out', async ({ authPage, user, page }) => {
    await authPage.goto();
    await authPage.signIn(user.email, 'definitely-wrong');

    await expect(authPage.error).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
    expect(await page.evaluate(() => window.localStorage.getItem('token'))).toBeNull();
  });

  test('empty fields are blocked by the form before any request is sent', async ({ authPage, page }) => {
    let authCalls = 0;
    page.on('request', (req) => req.url().includes('/auth/') && authCalls++);

    await authPage.goto();
    await authPage.signInButton.click();

    await expect(page).toHaveURL(/\/login/);
    // Native HTML5 validation: the empty required email input reports itself as invalid.
    await expect
      .poll(() => authPage.email.evaluate((el: HTMLInputElement) => el.validity.valueMissing))
      .toBe(true);
    expect(authCalls).toBe(0);
  });

  test('a server error (HTTP 500) shows the fallback message instead of crashing', async ({ authPage, page }) => {
    await mockApi(page, '**/auth/authenticate', { status: 500, body: {} }, 'POST');

    await authPage.goto();
    await authPage.signIn('anyone@example.test', 'whatever1');

    await expect(authPage.error).toHaveText(/Authentication failed/);
    await expect(page).toHaveURL(/\/login/);
  });

  test('visiting a protected page while signed out redirects to the login page', async ({ page, authPage }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
    await expect(authPage.heading).toBeVisible();
  });

  test('the form toggles between sign-in and register modes', async ({ authPage }) => {
    await authPage.goto();
    await expect(authPage.firstName).toBeHidden();

    await authPage.switchToRegister.click();
    await expect(authPage.firstName).toBeVisible();
    await expect(authPage.registerButton).toBeVisible();

    await authPage.switchToSignIn.click();
    await expect(authPage.firstName).toBeHidden();
  });
});
