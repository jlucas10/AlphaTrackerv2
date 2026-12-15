import { test, expect } from '../fixtures';

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

test.describe('accounts API', () => {
  test('the first account is created as primary, the second is not', async ({ request, user }) => {
    const body = { firm: 'Topstep', startingBalance: 50000, maxDrawdown: 2000, profitTarget: 3000, accountType: 'EVALUATION' };

    const first = await request.post('accounts', { headers: bearer(user.token), data: { ...body, name: 'First' } });
    expect(first.status()).toBe(201);
    expect(await first.json()).toMatchObject({
      name: 'First',
      isPrimary: true,
      status: 'ACTIVE',
      currentBalance: 50000,
      drawdownFloor: 48000, // starting balance minus max drawdown
    });

    const second = await request.post('accounts', { headers: bearer(user.token), data: { ...body, name: 'Second' } });
    expect((await second.json()).isPrimary).toBe(false);
  });

  test('invalid accounts are rejected with a 400', async ({ request, user }) => {
    const valid = { name: 'Acct', firm: 'Apex', startingBalance: 50000, maxDrawdown: 2500 };
    const cases: Array<[string, Record<string, unknown>, RegExp]> = [
      ['zero drawdown', { maxDrawdown: 0 }, /Max drawdown limit must be greater than 0/],
      ['negative starting balance', { startingBalance: -1 }, /./],
      ['missing name', { name: '' }, /./],
    ];
    for (const [label, patch, message] of cases) {
      const res = await request.post('accounts', { headers: bearer(user.token), data: { ...valid, ...patch } });
      expect(res.status(), label).toBe(400);
      expect((await res.json()).message, label).toMatch(message);
    }
    const list = await (await request.get('accounts', { headers: bearer(user.token) })).json();
    expect(list).toHaveLength(0);
  });
});
