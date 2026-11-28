import { expect, test } from '@playwright/test';
import { unlockWallet } from '../helpers';

test.describe('payment requests', () => {
  test.skip(
    process.env.E2E_MODE !== 'live',
    'requires the live IDIF backend',
  );

  test('creates an invoice and projects it for the payer', async ({
    page,
    request,
  }) => {
    const ownerDid = process.env.E2E_LIVE_OWNER_DID;
    const ownerToken = process.env.E2E_LIVE_OWNER_TOKEN;
    if (!ownerDid || !ownerToken) throw new Error('live seed identity missing');
    const memo = `E2E invoice ${Date.now().toString(36)}`;

    await unlockWallet(page, '/profile/billing/request');
    await page.getByPlaceholder('did:idif:user-...').fill(ownerDid);
    await page.getByPlaceholder('0.00').fill('42');
    await page.getByPlaceholder('e.g. Design review payment').fill(memo);
    await page.getByText('Sign & Send Request').click();

    await expect
      .poll(
        async () => {
          const res = await request.get(
            'http://127.0.0.1:8110/payment-requests',
            {
              params: { did: ownerDid },
              headers: { authorization: `Bearer ${ownerToken}` },
            },
          );
          if (!res.ok()) return 0;
          const body = (await res.json()) as {
            items?: Array<{ amount: number; description: string }>;
          };
          return body.items?.filter(
            (item) => item.amount === 42 && item.description === memo,
          ).length ?? 0;
        },
        { timeout: 20_000 },
      )
      .toBe(1);
  });
});
