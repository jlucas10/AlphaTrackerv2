import { readFileSync } from 'node:fs';
import { test, expect } from '../fixtures';
import { TOPSTEPX_CSV } from '../fixtures/paths';

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
const csv = () => ({ name: 'trades.csv', mimeType: 'text/csv', buffer: readFileSync(TOPSTEPX_CSV) });

test.describe('CSV import API', () => {
  test('preview -> confirm creates trades, and re-importing the same file is idempotent', async ({ request, api, user }) => {
    const account = await api.createAccount(user.token);
    const form = () => ({ file: csv(), source: 'TOPSTEPX', accountIds: String(account.id) });

    const preview = await request.post('imports/preview', { headers: bearer(user.token), multipart: form() });
    expect(preview.status()).toBe(200);
    const { summary } = await preview.json();
    expect(summary.total).toBeGreaterThan(0);
    expect(summary.errors).toBe(0);
    expect(summary.tradesToCreate).toBe(summary.ready);

    const first = await request.post('imports/confirm', { headers: bearer(user.token), multipart: form() });
    expect(first.status()).toBe(200);
    const firstBody = await first.json();
    expect(firstBody).toMatchObject({ created: summary.tradesToCreate, skipped: 0, failed: 0 });
    expect(await api.listTrades(user.token)).toHaveLength(firstBody.created);

    // Same file again: every row is already there, nothing new is created.
    const again = await request.post('imports/confirm', { headers: bearer(user.token), multipart: form() });
    expect(await again.json()).toMatchObject({ created: 0, skipped: firstBody.created, failed: 0 });
    expect(await api.listTrades(user.token)).toHaveLength(firstBody.created);
  });

  test('rejects a file that is not a TopstepX export, and an account you do not own', async ({ request, api, user }) => {
    const account = await api.createAccount(user.token);
    const notCsv = { name: 'bad.csv', mimeType: 'text/csv', buffer: Buffer.from('a,b,c\n1,2,3\n') };

    const wrong = await request.post('imports/preview', {
      headers: bearer(user.token),
      multipart: { file: notCsv, source: 'TOPSTEPX', accountIds: String(account.id) },
    });
    expect(wrong.status()).toBe(400);
    expect((await wrong.json()).message).toMatch(/does not look like a TopstepX/);

    const intruder = await api.registerUser();
    const foreign = await request.post('imports/preview', {
      headers: bearer(intruder.token),
      multipart: { file: csv(), source: 'TOPSTEPX', accountIds: String(account.id) },
    });
    expect(foreign.status()).toBe(403);
  });
});
