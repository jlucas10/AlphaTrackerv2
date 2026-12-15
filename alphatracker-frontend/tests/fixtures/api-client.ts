import { request, type APIRequestContext } from '@playwright/test';
import { API_URL } from './paths';

export interface TestUser {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  token: string;
}

export interface TradeInput {
  ticker?: string;
  direction?: 'LONG' | 'SHORT';
  entryPrice?: number;
  exitPrice?: number;
  contracts?: number;
  tradeDate?: string;
  accountId?: number;
}

export interface AccountInput {
  name?: string;
  firm?: string;
  accountType?: 'EVALUATION' | 'FUNDED';
  startingBalance?: number;
  profitTarget?: number;
  maxDrawdown?: number;
  drawdownMode?: 'END_OF_DAY' | 'PER_TRADE_CLOSE';
}

/** A unique email per call: parallel workers and re-runs never collide, and no cleanup of users is needed. */
export function uniqueEmail(prefix = 'e2e'): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${rand}@example.test`;
}

/**
 * Thin wrapper over Playwright's APIRequestContext for arranging test data quickly through the backend
 * instead of clicking through the UI (faster and far less flaky than UI-driven setup).
 */
export class ApiClient {
  private constructor(private readonly ctx: APIRequestContext) {}

  static async create(): Promise<ApiClient> {
    // Trailing slash + relative paths: 'auth/register' resolves to <API_URL>/auth/register.
    return new ApiClient(await request.newContext({ baseURL: `${API_URL}/` }));
  }

  dispose() {
    return this.ctx.dispose();
  }

  async registerUser(overrides: Partial<TestUser> = {}): Promise<TestUser> {
    const user = {
      email: overrides.email ?? uniqueEmail(),
      password: overrides.password ?? 'Passw0rd!test',
      firstName: overrides.firstName ?? 'Ada',
      lastName: overrides.lastName ?? 'Tester',
    };
    const res = await this.ctx.post('auth/register', { data: user });
    if (!res.ok()) throw new Error(`register failed: ${res.status()} ${await res.text()}`);
    const { token } = await res.json();
    return { ...user, token };
  }

  private auth(token: string) {
    return { Authorization: `Bearer ${token}` };
  }

  async createAccount(token: string, input: AccountInput = {}) {
    const res = await this.ctx.post('accounts', {
      headers: this.auth(token),
      data: {
        name: 'Test Eval 50k',
        firm: 'Apex',
        accountType: 'EVALUATION',
        startingBalance: 50000,
        profitTarget: 3000,
        maxDrawdown: 2500,
        drawdownMode: 'END_OF_DAY',
        ...input,
      },
    });
    if (res.status() !== 201) throw new Error(`createAccount failed: ${res.status()} ${await res.text()}`);
    return res.json();
  }

  async createTrade(token: string, input: TradeInput = {}) {
    const res = await this.ctx.post('trades', {
      headers: this.auth(token),
      data: { ticker: 'MNQ', direction: 'LONG', entryPrice: 100, exitPrice: 110, contracts: 5, ...input },
    });
    if (!res.ok()) throw new Error(`createTrade failed: ${res.status()} ${await res.text()}`);
    return res.json();
  }

  async listTrades(token: string): Promise<Array<{ id: number }>> {
    const res = await this.ctx.get('trades', { headers: this.auth(token) });
    return res.json();
  }

  /** Test cleanup: removes every trade the user still has (also reverses account balances server-side). */
  async deleteAllTrades(token: string) {
    for (const trade of await this.listTrades(token)) {
      await this.ctx.delete(`trades/${trade.id}`, { headers: this.auth(token) });
    }
  }
}
