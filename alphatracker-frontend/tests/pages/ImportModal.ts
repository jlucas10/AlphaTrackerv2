import type { Locator, Page } from '@playwright/test';

/** The 3-step "Import Trades" wizard: choose file -> review -> done. */
export class ImportModal {
  readonly dialog: Locator;
  readonly file: Locator;
  readonly previewButton: Locator;
  readonly importButton: Locator;
  readonly doneButton: Locator;
  readonly created: Locator;
  readonly skipped: Locator;
  readonly error: Locator;

  constructor(page: Page) {
    this.dialog = page.getByRole('dialog', { name: /Import Trades/ });
    this.file = this.dialog.getByLabel('File');
    this.previewButton = this.dialog.getByRole('button', { name: 'Preview' });
    this.importButton = this.dialog.getByRole('button', { name: /^Import \d+ trades?$/ });
    this.doneButton = this.dialog.getByRole('button', { name: 'Done' });
    // The result numbers have no accessible name, so this is a justified use of data-testid.
    this.created = this.dialog.getByTestId('import-created');
    this.skipped = this.dialog.getByTestId('import-skipped');
    this.error = this.dialog.getByRole('alert');
  }

  accountCheckbox(accountName: string) {
    return this.dialog.getByRole('checkbox', { name: new RegExp(accountName) });
  }
}
