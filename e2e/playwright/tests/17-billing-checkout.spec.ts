import { expect, test } from '@playwright/test';
import { unlockWallet } from '../helpers';

test.describe('billing checkout', () => {
  test.skip(
    process.env.E2E_MODE !== 'live',
    'requires the live IDIF backend and the E2E plan/settlement hooks',
  );

  test('subscribes to a plan through the settlement handoff', async ({
    page,
  }) => {
    await unlockWallet(
      page,
      '/profile/billing/subscribe?planId=Freelancer&period=monthly',
    );

    await expect(page.getByText('Selected Plan')).toBeVisible();
    await page.getByText('Continue to Payment').click();
    await page
      .getByPlaceholder('0x… / transaction hash')
      .fill(`E2E-BILLING-${Date.now().toString(36)}`);
    await page.getByText('Verify & Activate').click();

    await expect(page.getByText('Subscription Activated!')).toBeVisible({
      timeout: 30_000,
    });
    await page.getByText('Done', { exact: true }).click();

    // The projection cache now reflects the active plan.
    await expect(page.getByText(/Freelancer/).first()).toBeVisible({
      timeout: 20_000,
    });
  });
});
