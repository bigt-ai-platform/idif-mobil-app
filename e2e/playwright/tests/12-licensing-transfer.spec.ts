import { expect, test } from '@playwright/test';
import { publishIdea, unlockWallet } from '../helpers';

test.describe('licensing and transfer', () => {
  test.skip(
    process.env.E2E_MODE !== 'live' || process.env.E2E_STACK === 'dai',
    'requires the live IDIF backend and chain anchoring',
  );

  test('grants a license and transfers the IP', async ({ page, request }) => {
    const ownerDid = process.env.E2E_LIVE_OWNER_DID;
    expect(ownerDid, 'the live seed must export a DID').toBeTruthy();

    const ipId = await publishIdea(
      page,
      `E2E License IP ${Date.now().toString(36)}`,
    );

    // ── Grant license ────────────────────────────────────────────────────
    await unlockWallet(page, `/ip/${ipId}/license`);
    await page.getByTestId('licensee-did-input').fill(ownerDid!);
    await page
      .getByPlaceholder('e.g. Territory, field of use, or channel')
      .fill('Worldwide');
    await page.getByPlaceholder('4.5').fill('5');
    await page.getByPlaceholder('cid:agreement-hash').fill('cid:e2e-agreement');
    await page.getByText('Review license').click();
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByText('Grant license').last().click();
    await expect(page.getByText(/License (Granted|submitted)/)).toBeVisible({
      timeout: 20_000,
    });

    const licensed = await request.get(`http://127.0.0.1:8110/ip/${ipId}`);
    expect(licensed.ok()).toBeTruthy();
    const licensedBody = (await licensed.json()) as {
      licenses: Array<{ licensee: string }>;
    };
    expect(
      licensedBody.licenses.some((license) => license.licensee === ownerDid),
    ).toBeTruthy();

    // ── Transfer ownership ───────────────────────────────────────────────
    await unlockWallet(page, `/ip/${ipId}/transfer`);
    await page.getByTestId('transfer-did-input').fill(ownerDid!);
    await page.getByTestId('transfer-confirm-input').fill('TRANSFER');
    await page.getByText('Transfer rights').last().click();
    await expect(
      page.getByText('Ownership transfer confirmed on-chain'),
    ).toBeVisible({ timeout: 20_000 });

    const transferred = await request.get(`http://127.0.0.1:8110/ip/${ipId}`);
    const transferredBody = (await transferred.json()) as {
      transfer: { to: string } | null;
    };
    expect(transferredBody.transfer?.to).toBe(ownerDid);
  });
});
