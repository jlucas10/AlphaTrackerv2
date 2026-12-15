import { test, expect } from '../fixtures';

test.describe('prop accounts', () => {
  test('creating an account selects it and shows its balance and progress', async ({ dashboard, page }) => {
    await dashboard.goto();
    await expect(page.getByText('Cumulative P/L')).toBeVisible(); // no account yet

    await dashboard.addAccountButton.click();
    await dashboard.accountModal.create('UI Eval 50k', 'Apex');

    await expect(dashboard.accountModal.dialog).toBeHidden();
    await expect(dashboard.accountSelect.getByRole('option', { name: /UI Eval 50k/ })).toHaveCount(1);
    await expect(page.getByText('Account Balance')).toBeVisible();
    await expect(page.getByRole('progressbar', { name: 'Progress toward profit target' })).toBeVisible();
  });

  test('an invalid account is rejected by the server and the error is shown', async ({ dashboard }) => {
    await dashboard.goto();
    await dashboard.addAccountButton.click();
    await dashboard.accountModal.maxDrawdown.fill('0'); // the backend requires > 0
    await dashboard.accountModal.create('Bad account', 'Apex');

    await expect(dashboard.accountModal.error).toHaveText(/Max drawdown limit must be greater than 0/);
    await expect(dashboard.accountModal.dialog).toBeVisible();
  });

  test('a trade logged into an account moves that account balance', async ({ dashboard, api, user }) => {
    await api.createAccount(user.token, { name: 'Balance Check', startingBalance: 50000 });
    await dashboard.goto();
    await expect(dashboard.accountSelect.getByRole('option', { name: /Balance Check/ })).toHaveCount(1);

    await dashboard.logTradeButton.click();
    await dashboard.tradeModal.logTrade({ instrument: 'MNQ', entry: '100', exit: '110', contracts: '5' });

    await expect(dashboard.tradeRows('MNQ')).toHaveCount(1);
    await expect(dashboard.balance).toHaveText('$50,100.00');
  });
});
