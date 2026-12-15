import { test, expect } from '../fixtures';
import { uniqueEmail } from '../fixtures/api-client';

/**
 * Teaching note: the `request` fixture is Playwright's HTTP client. No browser starts, so these run in
 * milliseconds. They sit at the bottom of the test pyramid: many cheap checks on rules the UI relies on.
 * Statuses asserted here were observed from the real backend, not guessed (e.g. unauthenticated = 403).
 */
test.describe('auth API', () => {
  test('register returns a JWT and /users/me returns the profile', async ({ request }) => {
    const email = uniqueEmail('register');
    const res = await request.post('auth/register', {
      data: { firstName: 'Grace', lastName: 'Hopper', email, password: 'Passw0rd!test' },
    });
    expect(res.status()).toBe(200);
    const { token } = await res.json();
    expect(token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/); // three base64url segments = a JWT

    const me = await request.get('users/me', { headers: { Authorization: `Bearer ${token}` } });
    expect(me.status()).toBe(200);
    expect(await me.json()).toEqual({ firstName: 'Grace', lastName: 'Hopper', email, demo: false });
  });

  test('authenticate accepts valid credentials and rejects a wrong password', async ({ request, user }) => {
    const ok = await request.post('auth/authenticate', { data: { email: user.email, password: user.password } });
    expect(ok.status()).toBe(200);
    expect(await ok.json()).toHaveProperty('token');

    const bad = await request.post('auth/authenticate', { data: { email: user.email, password: 'not-the-password' } });
    expect(bad.status()).toBe(403);
    expect(await bad.text()).not.toContain('token'); // never leak a token on failure
  });

  test('a duplicate registration is rejected and cannot take over the account', async ({ request, user }) => {
    const dup = await request.post('auth/register', {
      data: { firstName: 'Evil', lastName: 'Twin', email: user.email, password: 'Different1!' },
    });
    expect(dup.ok()).toBe(false);

    // The original password must still work.
    const login = await request.post('auth/authenticate', { data: { email: user.email, password: user.password } });
    expect(login.status()).toBe(200);
  });

  test('protected endpoints refuse missing and malformed tokens', async ({ request }) => {
    for (const path of ['users/me', 'trades', 'accounts']) {
      expect((await request.get(path)).status(), `${path} without a token`).toBe(403);
      const garbage = await request.get(path, { headers: { Authorization: 'Bearer not.a.jwt' } });
      expect(garbage.status(), `${path} with a garbage token`).toBe(403);
    }
  });
});
