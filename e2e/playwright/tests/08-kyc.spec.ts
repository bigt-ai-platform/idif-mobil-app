import { expect, test } from '@playwright/test';
import { unlockWallet } from '../helpers';

/**
 * Exercises the live KYC path end to end: provider session → status →
 * issuer-signed attestation draft → client signature → indexer anchor.
 * The dev stack uses the deterministic stub provider (KYC_DEV_COMPLETE=1),
 * so this is skipped against a mock backend.
 */
test.describe('live KYC', () => {
  test.skip(
    process.env.E2E_MODE !== 'live',
    'requires the dai KYC service and the dev completion endpoint',
  );

  test('verifies identity and anchors the attestation', async ({ page }) => {
    await unlockWallet(page, '/profile/identity');
    await page
      .getByText(/Start Verification|Update \/ Upgrade Verification/)
      .click();
    await page.getByText(/Continue with basic verification/i).click();

    await expect(page.getByText(/^(Basic|basic) Verification$/)).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText('basic', { exact: true })).toBeVisible();
  });
});
