import { expect, test } from '@playwright/test';
import { unlockWallet } from '../helpers';

test.describe('campaign pledge', () => {
  test.skip(
    process.env.E2E_MODE !== 'live',
    'requires the live IDIF backend and the E2E settlement hook',
  );

  test('anchors a pledge after the payment handoff', async ({
    page,
    request,
  }) => {
    const campaignId = process.env.E2E_LIVE_CAMPAIGN_ID;
    if (!campaignId) throw new Error('live campaign fixture missing');

    const before = await request.get(
      `http://127.0.0.1:8110/campaigns/${campaignId}`,
    );
    const beforeBody = (await before.json()) as {
      campaign: { raised: number };
      pledges: unknown[];
    };

    await unlockWallet(page, `/funding/support/${campaignId}`);
    await page.getByText('Proceed to Payment').click();

    const risk = page.getByText('I understand, continue');
    if (await risk.isVisible().catch(() => false)) await risk.click();

    await page
      .getByPlaceholder('0x… / transaction hash')
      .fill(`E2E-PLEDGE-${Date.now().toString(36)}`);
    await page.getByText('Verify transfer').click();

    await page.waitForURL(new RegExp(`/funding/campaign/${campaignId}`), {
      timeout: 30_000,
    });

    await expect
      .poll(
        async () => {
          const res = await request.get(
            `http://127.0.0.1:8110/campaigns/${campaignId}`,
          );
          if (!res.ok()) return 0;
          const body = (await res.json()) as {
            campaign: { raised: number };
            pledges: unknown[];
          };
          return body.pledges.length;
        },
        { timeout: 20_000 },
      )
      .toBeGreaterThan(beforeBody.pledges.length);

    const after = await request.get(
      `http://127.0.0.1:8110/campaigns/${campaignId}`,
    );
    const afterBody = (await after.json()) as {
      campaign: { raised: number; pendingRaised: number; owner: string };
      pledges: Array<{
        backer: string | null;
        amount: number;
        currency: string;
        txRef: string | null;
        status: string;
      }>;
    };
    const pledge = afterBody.pledges.find((item) =>
      item.txRef?.startsWith('E2E-PLEDGE-'),
    );
    if (!pledge) throw new Error('pledge projection missing');
    expect(pledge.status).toBe('pending');
    expect(pledge.backer).toBeTruthy();
    // A pending commitment is not money raised.
    expect(afterBody.campaign.raised).toBe(beforeBody.campaign.raised);
    expect(afterBody.campaign.pendingRaised).toBeGreaterThanOrEqual(
      pledge.amount,
    );

    // The trusted verifier is the only path that marks the pledge settled.
    const settle = await request.post(
      `http://127.0.0.1:8110/pledges/${campaignId}/settle`,
      {
        headers: {
          'x-idif-confirm-token':
            process.env.IDIF_CONFIRM_TOKEN ?? 'local-dev-idif-confirm',
        },
        data: {
          backerDid: pledge.backer,
          txRef: pledge.txRef,
          amount: pledge.amount,
          currency: pledge.currency,
          payeeDid: afterBody.campaign.owner,
        },
      },
    );
    expect(settle.ok()).toBe(true);

    await expect
      .poll(
        async () => {
          const res = await request.get(
            `http://127.0.0.1:8110/campaigns/${campaignId}`,
          );
          if (!res.ok()) return 0;
          const body = (await res.json()) as { campaign: { raised: number } };
          return body.campaign.raised;
        },
        { timeout: 20_000 },
      )
      .toBeGreaterThan(beforeBody.campaign.raised);
  });
});
