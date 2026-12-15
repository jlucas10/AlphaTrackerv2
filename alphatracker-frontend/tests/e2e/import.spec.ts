import { test, expect } from '../fixtures';
import { TOPSTEPX_CSV } from '../fixtures/paths';

test.describe('CSV import', () => {
  test('the wizard previews a TopstepX export, imports it, and lists the trades', async ({ dashboard, api, user }) => {
    await api.createAccount(user.token, { name: 'Import Target' });
    await dashboard.goto();

    const modal = dashboard.importModal;
    await dashboard.importButton.click();
    await expect(modal.dialog).toContainText('1 of 3');

    await modal.accountCheckbox('Import Target').check();
    await modal.file.setInputFiles(TOPSTEPX_CSV); // sets the <input type=file> without a native picker
    await modal.previewButton.click();

    await expect(modal.dialog).toContainText('2 of 3');
    await modal.importButton.click();

    await expect(modal.dialog).toContainText('3 of 3');
    await expect(modal.created).toHaveText('21');
    await expect(modal.skipped).toHaveText('0');
    await modal.doneButton.click();

    await expect(dashboard.tradeRows()).toHaveCount(21);
  });

  test('importing the same file twice skips every duplicate', async ({ dashboard, api, user }) => {
    await api.createAccount(user.token, { name: 'Dup Target' });
    await dashboard.goto();
    // First import through the UI...
    await dashboard.importButton.click();
    await dashboard.importModal.accountCheckbox('Dup Target').check();
    await dashboard.importModal.file.setInputFiles(TOPSTEPX_CSV);
    await dashboard.importModal.previewButton.click();
    await dashboard.importModal.importButton.click();
    await expect(dashboard.importModal.created).toHaveText('21');
    await dashboard.importModal.doneButton.click();

    // ...second time: nothing new to import.
    await dashboard.importButton.click();
    await dashboard.importModal.accountCheckbox('Dup Target').check();
    await dashboard.importModal.file.setInputFiles(TOPSTEPX_CSV);
    await dashboard.importModal.previewButton.click();

    await expect(dashboard.importModal.dialog.getByRole('button', { name: 'Nothing new to import' })).toBeDisabled();
  });

  test('a user with no accounts is told to create one first', async ({ dashboard }) => {
    await dashboard.goto();
    await dashboard.importButton.click();

    await expect(dashboard.importModal.dialog.getByText('Create a prop account first')).toBeVisible();
    await expect(dashboard.importModal.previewButton).toBeDisabled();
  });
});
