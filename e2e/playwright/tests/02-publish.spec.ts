import { expect, test } from '@playwright/test';
import { publishToReview, unlockWallet } from '../helpers';

test.describe('publish', () => {
  test('hashes the selected file and anchors an IP registration', async ({ page }) => {
    test.skip(
      process.env.E2E_STACK === 'dai',
      'publishing anchors through L1-SOCIAL; use the full stack',
    );
    await unlockWallet(page);
    await publishToReview(
      page,
      'E2E Proof Protocol',
      'A deterministic end-to-end proof used by the Playwright suite. It commits to the uploaded bytes.',
    );
    await page.getByText(/I confirm that I am the sole inventor/).click();
    await page.getByText(/Publish to Ledger/).click();
    await page.getByText('Continue to wallet unlock', { exact: true }).click();

    await expect(page.getByText('Record submitted')).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByText('View proof certificate')).toBeVisible();
  });
});
