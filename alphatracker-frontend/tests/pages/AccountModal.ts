import type { Locator, Page } from '@playwright/test';

/** The "Create Prop Account" dialog. */
export class AccountModal {
  readonly dialog: Locator;
  readonly name: Locator;
  readonly firm: Locator;
  readonly startingBalance: Locator;
  readonly maxDrawdown: Locator;
  readonly createButton: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    this.dialog = page.getByRole('dialog', { name: 'Create Prop Account' });
    this.name = this.dialog.getByLabel('Account Label');
    this.firm = this.dialog.getByLabel('Prop Firm');
    this.startingBalance = this.dialog.getByLabel('Starting ($)');
    this.maxDrawdown = this.dialog.getByLabel('Max DD ($)');
    this.createButton = this.dialog.getByRole('button', { name: 'Create Account' });
    this.error = this.dialog.getByRole('alert');
  }

  async create(name: string, firm: string) {
    await this.name.fill(name);
    await this.firm.fill(firm);
    await this.createButton.click();
  }
}
