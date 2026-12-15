import { test, expect } from '../fixtures';

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

test.describe('trades API', () => {
  test('creating a trade derives P/L server-side and moves the account balance', async ({ request, api, user }) => {
    const account = await api.createAccount(user.token, { startingBalance: 50000 });

    // MNQ is worth $2 per point per contract: (110 - 100) * 2 * 5 contracts = $100.
    const res = await request.post('trades', {
      headers: bearer(user.token),
      data: { ticker: 'MNQ', direction: 'LONG', entryPrice: 100, exitPrice: 110, contracts: 5, accountId: account.id },
    });
    expect(res.status()).toBe(200);
    expect(await res.json()).toMatchObject({
      ticker: 'MNQ',
      direction: 'LONG',
      contracts: 5,
      profitLoss: 100,
      accountId: account.id,
    });

    const accounts = await (await request.get('accounts', { headers: bearer(user.token) })).json();
    expect(accounts[0]).toMatchObject({ currentBalance: 50100, profit: 100 });
  });

  test('a SHORT that goes down is a win', async ({ request, user }) => {
    const res = await request.post('trades', {
      headers: bearer(user.token),
      data: { ticker: 'ES', direction: 'SHORT', entryPrice: 5000, exitPrice: 4990, contracts: 1 },
    });
    expect(res.status()).toBe(200);
    expect((await res.json()).profitLoss).toBe(500); // 10 points * $50 * 1 contract
  });

  test('invalid trades are rejected with a 400 and a readable message', async ({ request, user }) => {
    const valid = { ticker: 'MNQ', direction: 'LONG', entryPrice: 100, exitPrice: 110, contracts: 1 };
    const cases: Array<[string, Record<string, unknown>, RegExp]> = [
      ['unknown ticker', { ticker: 'ZZZ' }, /Unsupported ticker 'ZZZ'/],
      ['zero contracts', { contracts: 0 }, /Contract count must be at least 1/],
      ['negative entry price', { entryPrice: -5 }, /greater than zero/],
      ['bad direction', { direction: 'SIDEWAYS' }, /LONG or SHORT/],
    ];
    for (const [label, patch, message] of cases) {
      const res = await request.post('trades', { headers: bearer(user.token), data: { ...valid, ...patch } });
      expect(res.status(), label).toBe(400);
      expect((await res.json()).message, label).toMatch(message);
    }
    expect(await api_trades(request, user.token)).toHaveLength(0); // nothing was saved
  });

  test("users cannot read or delete each other's trades; a missing id is a 400", async ({ request, api, user }) => {
    const other = await api.registerUser();
    const trade = await api.createTrade(user.token);

    const read = await request.get(`trades/${trade.id}`, { headers: bearer(other.token) });
    expect(read.status()).toBe(403);
    const del = await request.delete(`trades/${trade.id}`, { headers: bearer(other.token) });
    expect(del.status()).toBe(403);

    // The owner's trade survived the attempted delete.
    expect((await request.get(`trades/${trade.id}`, { headers: bearer(user.token) })).status()).toBe(200);

    // This API reports "not found" as 400 (IllegalArgumentException), a quirk worth pinning down in a test.
    const missing = await request.get('trades/999999999', { headers: bearer(user.token) });
    expect(missing.status()).toBe(400);
    expect((await missing.json()).message).toMatch(/not found/i);
  });

  test('deleting a trade removes it and reverses the balance', async ({ request, api, user }) => {
    const account = await api.createAccount(user.token);
    const trade = await api.createTrade(user.token, { accountId: account.id });

    const del = await request.delete(`trades/${trade.id}`, { headers: bearer(user.token) });
    expect(del.status()).toBe(200);
    expect(await api_trades(request, user.token)).toHaveLength(0);

    const [acct] = await (await request.get('accounts', { headers: bearer(user.token) })).json();
    expect(acct.currentBalance).toBe(account.startingBalance);
  });
});

async function api_trades(request: import('@playwright/test').APIRequestContext, token: string) {
  return (await request.get('trades', { headers: bearer(token) })).json();
}
