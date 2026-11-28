import { expect, test } from '@playwright/test';
import { goTab, unlockWallet } from '../helpers';

test.describe('dai tasks', () => {
  test('creates a task from the board screen', async ({ page }) => {
    await unlockWallet(page);
    await goTab(page, /Dashboard/i);
    await page.getByText('Open tasks', { exact: true }).click();
    await expect(page.getByText('Verifiable Tasks')).toBeVisible();

    await page.getByTestId('task-title-input').fill('E2E circuit review');
    await page
      .getByTestId('task-spec-input')
      .fill('Review the zk circuit constraints against the spec.');
    await page.getByTestId('task-create-btn').click();

    await expect(page.getByText('Task anchored to the ledger.')).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText('E2E circuit review')).toBeVisible();
  });
});
