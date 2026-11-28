import { expect, test } from '@playwright/test';
import { goTab } from '../helpers';

test.describe('wallet read view', () => {
  test('shows the encrypted wallet file state and token balance', async ({ page }) => {
    await page.goto('/');
    await goTab(page, /Profile/i);
    await page.getByText('Wallet', { exact: true }).first().click();

    await expect(page.getByText('AVAILABLE BALANCE')).toBeVisible();
    await expect(page.getByText('BIG', { exact: true }).first()).toBeVisible();
    await expect(page.getByText(/WALLET FILE/i)).toBeVisible();
    await expect(page.getByText(/Wallet is locked|Wallet unlocked/)).toBeVisible();
  });
});
