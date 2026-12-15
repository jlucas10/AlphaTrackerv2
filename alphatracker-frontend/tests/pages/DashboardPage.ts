import type { Locator, Page } from '@playwright/test';
import { AccountModal } from './AccountModal';
import { AssistantPanel } from './AssistantPanel';
import { ImportModal } from './ImportModal';
import { TradeModal } from './TradeModal';

/** The main dashboard: account picker, trade table, and the entry points to each dialog. */
export class DashboardPage {
  readonly tradeModal: TradeModal;
  readonly accountModal: AccountModal;
  readonly importModal: ImportModal;
  readonly assistant: AssistantPanel;

  readonly logTradeButton: Locator;
  readonly importButton: Locator;
  readonly addAccountButton: Locator;
  readonly accountSelect: Locator;
  readonly signOutButton: Locator;
  readonly emptyState: Locator;
  /** The headline balance. A testid is justified: the same $ figure also appears in the drawdown gauge. */
  readonly balance: Locator;
  readonly loadError: Locator;

  constructor(private readonly page: Page) {
    this.tradeModal = new TradeModal(page);
    this.accountModal = new AccountModal(page);
    this.importModal = new ImportModal(page);
    this.assistant = new AssistantPanel(page);

    this.logTradeButton = page.getByRole('button', { name: '+ Log Trade' });
    this.importButton = page.getByRole('button', { name: 'Import trades' });
    this.addAccountButton = page.getByRole('button', { name: '+ Account' });
    // exact: true so 'Account' doesn't also match 'Trading Account' in the trade dialog.
    this.accountSelect = page.getByLabel('Account', { exact: true });
    this.signOutButton = page.getByRole('button', { name: 'Sign Out' });
    this.emptyState = page.getByText('No trades logged yet');
    this.balance = page.getByTestId('balance');
    this.loadError = page.getByText(/Failed to load trades/);
  }

  async goto() {
    await this.page.goto('/dashboard');
  }

  /** Rows of the trade table that contain the given text (e.g. a ticker or a P/L amount). */
  tradeRows(containing?: string | RegExp) {
    const rows = this.page.getByRole('row').filter({ has: this.page.getByRole('button', { name: 'Delete trade' }) });
    return containing ? rows.filter({ hasText: containing }) : rows;
  }

  async deleteFirstTrade() {
    // The app asks `window.confirm(...)`; Playwright auto-dismisses dialogs unless we accept them.
    this.page.once('dialog', (dialog) => dialog.accept());
    await this.page.getByRole('button', { name: 'Delete trade' }).first().click();
  }
}
