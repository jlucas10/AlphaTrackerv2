import { test, expect } from '../fixtures';
import { mockApi } from '../fixtures/mocks';

/** Each test gets a brand-new user (via the `user` fixture), so these can run in parallel safely. */
test.describe('trade journal', () => {
  test('a new user sees the empty state', async ({ dashboard }) => {
    await dashboard.goto();

    await expect(dashboard.emptyState).toBeVisible();
    await expect(dashboard.tradeRows()).toHaveCount(0);
  });

  test('logging a trade adds a row with the server-calculated P/L', async ({ dashboard }) => {
    await dashboard.goto();
    await dashboard.logTradeButton.click();
    // MNQ LONG 100 -> 110 on 5 contracts = $100 (the server owns the math, the UI just shows it).
    await dashboard.tradeModal.logTrade({ instrument: 'MNQ', direction: 'LONG', entry: '100', exit: '110', contracts: '5' });

    await expect(dashboard.tradeModal.dialog).toBeHidden();
    await expect(dashboard.tradeRows('MNQ')).toHaveCount(1);
    await expect(dashboard.tradeRows('MNQ')).toContainText('$100.00');
    await expect(dashboard.emptyState).toBeHidden();
  });

  test('a SHORT that falls shows a profit', async ({ dashboard }) => {
    await dashboard.goto();
    await dashboard.logTradeButton.click();
    await dashboard.tradeModal.logTrade({ instrument: 'ES', direction: 'SHORT', entry: '5000', exit: '4990' });

    await expect(dashboard.tradeRows('ES')).toContainText('$500.00');
  });

  test('required fields block submission and nothing is saved', async ({ dashboard, api, user }) => {
    await dashboard.goto();
    await dashboard.logTradeButton.click();
    await dashboard.tradeModal.saveButton.click(); // entry + exit prices left empty

    await expect(dashboard.tradeModal.dialog).toBeVisible(); // still open
    await expect
      .poll(() => dashboard.tradeModal.entryPrice.evaluate((el: HTMLInputElement) => el.validity.valueMissing))
      .toBe(true);
    expect(await api.listTrades(user.token)).toHaveLength(0);
  });

  test('a server-side validation error (HTTP 400) is shown inside the dialog', async ({ dashboard, page }) => {
    await mockApi(page, '**/api/v1/trades', { status: 400, body: { message: 'Contract count must be at least 1.' } }, 'POST');

    await dashboard.goto();
    await dashboard.logTradeButton.click();
    await dashboard.tradeModal.logTrade({ entry: '100', exit: '110' });

    await expect(dashboard.tradeModal.error).toHaveText('Contract count must be at least 1.');
    await expect(dashboard.tradeModal.dialog).toBeVisible(); // the user's input is not lost
  });

  test('deleting a trade removes the row and brings back the empty state', async ({ dashboard, api, user }) => {
    await api.createTrade(user.token, { ticker: 'NQ' }); // arranged through the API: fast, no UI clicking

    await dashboard.goto();
    await expect(dashboard.tradeRows('NQ')).toHaveCount(1);

    await dashboard.deleteFirstTrade();

    await expect(dashboard.tradeRows()).toHaveCount(0);
    await expect(dashboard.emptyState).toBeVisible();
    expect(await api.listTrades(user.token)).toHaveLength(0); // and it is really gone server-side
  });

  test('cancelling the delete confirmation keeps the trade', async ({ dashboard, page, api, user }) => {
    await api.createTrade(user.token, { ticker: 'YM' });
    await dashboard.goto();

    page.once('dialog', (d) => d.dismiss());
    await page.getByRole('button', { name: 'Delete trade' }).click();

    await expect(dashboard.tradeRows('YM')).toHaveCount(1);
    expect(await api.listTrades(user.token)).toHaveLength(1);
  });

  test('when the trades API fails (HTTP 500) the dashboard shows an error, not a blank page', async ({ dashboard, page }) => {
    await mockApi(page, '**/api/v1/trades*', { status: 500, body: { message: 'boom' } }, 'GET');

    await dashboard.goto();

    await expect(dashboard.loadError).toBeVisible();
    await expect(dashboard.logTradeButton).toBeVisible(); // the rest of the page still works
  });
});
