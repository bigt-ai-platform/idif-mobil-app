import { expect, test } from '@playwright/test';
import { unlockWallet } from '../helpers';

test.describe('KYC tiers', () => {
  test.skip(
    process.env.E2E_MODE !== 'live',
    'requires the idif-backend KYC service',
  );

  test('anchors an accredited attestation', async ({ page }) => {
    await unlockWallet(page, '/profile/identity');
    await page
      .getByText(/Start Verification|Update \/ Upgrade Verification/)
      .click();
    await page.getByText(/Continue with accredited verification/i).click();

    await expect(page.getByText(/^(Accredited|accredited) Verification$/)).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText('accredited', { exact: true })).toBeVisible();
  });

  test('rejected provider sessions expose no attestation', async ({ request }) => {
    const did = process.env.E2E_LIVE_OWNER_DID;
    if (!did) throw new Error('the live seed must export a DID');

    const session = await request.post('http://127.0.0.1:8110/kyc/session', {
      headers: { authorization: `Bearer ${process.env.E2E_LIVE_OWNER_TOKEN}` },
      data: { did, tier: 'basic' },
    });
    expect(session.ok()).toBeTruthy();
    const { reference } = (await session.json()) as { reference: string };

    const complete = await request.get('http://127.0.0.1:8110/kyc/complete', {
      params: { reference, did, tier: 'basic', decision: 'rejected' },
      headers: { accept: 'application/json' },
    });
    expect(complete.ok()).toBeTruthy();

    const status = await request.get('http://127.0.0.1:8110/kyc/status', {
      headers: { authorization: `Bearer ${process.env.E2E_LIVE_OWNER_TOKEN}` },
      params: { did },
    });
    expect(((await status.json()) as { status: string }).status).toBe(
      'rejected',
    );

    const attestation = await request.get(
      'http://127.0.0.1:8110/kyc/attestation',
      { params: { did }, headers: { authorization: `Bearer ${process.env.E2E_LIVE_OWNER_TOKEN}` } },
    );
    expect(attestation.status()).toBe(404);
  });
});
