import type { Locator, Page } from '@playwright/test';

/** The "Log Execution" dialog. Found by role + accessible name (we gave it aria-labelledby in the app). */
export class TradeModal {
  readonly dialog: Locator;
  readonly account: Locator;
  readonly instrument: Locator;
  readonly direction: Locator;
  readonly entryPrice: Locator;
  readonly exitPrice: Locator;
  readonly contracts: Locator;
  readonly saveButton: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    this.dialog = page.getByRole('dialog', { name: 'Log Execution' });
    // Scoped to the dialog so `Instrument`/`Account` can never match something on the page behind it.
    this.account = this.dialog.getByLabel('Trading Account');
    this.instrument = this.dialog.getByLabel('Instrument');
    this.direction = this.dialog.getByLabel('Direction');
    this.entryPrice = this.dialog.getByLabel('Entry Price');
    this.exitPrice = this.dialog.getByLabel('Exit Price');
    this.contracts = this.dialog.getByLabel('Contract Size');
    this.saveButton = this.dialog.getByRole('button', { name: 'Save Trade' });
    this.error = this.dialog.getByRole('alert');
  }

  async logTrade(t: { instrument?: string; direction?: 'LONG' | 'SHORT'; entry: string; exit: string; contracts?: string }) {
    if (t.instrument) await this.instrument.selectOption(t.instrument);
    if (t.direction) await this.direction.selectOption(t.direction);
    await this.entryPrice.fill(t.entry);
    await this.exitPrice.fill(t.exit);
    if (t.contracts) await this.contracts.fill(t.contracts);
    await this.saveButton.click();
  }
}
