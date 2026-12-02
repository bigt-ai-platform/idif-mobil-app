import { expect, test } from '@playwright/test';
import { createWalletFile, registerAccount, sessionToken } from '../helpers';

/**
 * Live registration journey: fresh browser, onboarding, sign-in key, wallet
 * file, then remove the extra account so the run leaves no projections behind.
 */
test.describe('live registration', () => {
  test.skip(process.env.E2E_MODE !== 'live', 'requires ./e2e/infra.sh up');

  test('registers a device, creates the wallet file and deletes the account', async ({
    browser,
    request,
  }) => {
    test.setTimeout(240_000);
    const context = await browser.newContext({
      baseURL: process.env.APP_URL ?? 'http://127.0.0.1:19006',
      viewport: { width: 412, height: 915 },
      // A manual context must not inherit the global setup's signed-in state.
      storageState: { cookies: [], origins: [] },
    });
    const page = await context.newPage();
    const tag = Date.now().toString(36);
    try {
      await registerAccount(page, {
        name: 'Live Registration',
        email: `live-${tag}@example.com`,
        handle: `live_${tag}`,
      });
      await expect(page.getByText('Dashboard').first()).toBeVisible({ timeout: 30_000 });

      // Registration creates the Ed25519 sign-in key; the on-chain wallet is
      // created here on web (native registration creates it inline).
      await createWalletFile(page);
      await expect(page.getByText('Wallet unlocked')).toBeVisible({ timeout: 30_000 });

      await page.goto('/profile/wallet');
      await expect(page.getByText('L0 balance')).toBeVisible({ timeout: 20_000 });
      await expect(page.getByText('L1 order balance')).toBeVisible({ timeout: 20_000 });
      await expect(page.getByText(/^1[1-9A-HJ-NP-Za-km-z]{25,}$/).first()).toBeVisible({
        timeout: 20_000,
      });

      const token = await sessionToken(page);
      expect(token, 'live session token').toBeTruthy();
      const base = (process.env.EXPO_PUBLIC_IDIF_URL ?? 'http://127.0.0.1:8110').replace(
        /\/+$/,
        '',
      );
      const deleted = await request.post(`${base}/account/delete`, {
        headers: { authorization: `Bearer ${token}` },
        data: {},
      });
      expect(deleted.ok(), `account delete -> ${deleted.status()}`).toBeTruthy();
    } finally {
      await context.close();
    }
  });
});
