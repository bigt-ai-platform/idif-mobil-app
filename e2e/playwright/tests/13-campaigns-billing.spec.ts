import { expect, test } from '@playwright/test';
import { unlockWallet } from '../helpers';

test.describe('campaigns and billing', () => {
  test.skip(
    process.env.E2E_MODE !== 'live',
    'requires the seeded live campaign/plan fixtures',
  );

  test('reads campaign, pledge, plan and invoice projections', async ({
    request,
  }) => {
    const campaignId = process.env.E2E_LIVE_CAMPAIGN_ID;
    const planId = process.env.E2E_LIVE_PLAN_ID;
    const requestId = process.env.E2E_LIVE_PAYMENT_REQUEST_ID;
    const ownerDid = process.env.E2E_LIVE_OWNER_DID;
    const ownerToken = process.env.E2E_LIVE_OWNER_TOKEN;
    if (!campaignId || !planId || !requestId || !ownerDid || !ownerToken) {
      throw new Error('live campaign/plan fixtures are missing');
    }

    const detailRes = await request.get(
      `http://127.0.0.1:8110/campaigns/${campaignId}`,
    );
    expect(detailRes.ok()).toBeTruthy();
    const detail = (await detailRes.json()) as {
      campaign: { title: string; raised: number; backers: number };
      milestones: unknown[];
      updates: unknown[];
      pledges: unknown[];
    };
    expect(detail.campaign.title).toContain('E2E Campaign');
    expect(detail.campaign.raised).toBe(250);
    expect(detail.campaign.backers).toBe(1);
    expect(detail.milestones).toHaveLength(1);
    expect(detail.updates).toHaveLength(1);
    expect(detail.pledges).toHaveLength(1);

    const plansRes = await request.get('http://127.0.0.1:8110/plans');
    const plans = (await plansRes.json()) as {
      items: Array<{ planId: string; tier: string }>;
    };
    expect(plans.items.some((plan) => plan.planId === planId)).toBeTruthy();

    const subsRes = await request.get('http://127.0.0.1:8110/subscriptions', {
      params: { did: ownerDid },
      headers: { authorization: `Bearer ${ownerToken}` },
    });
    const subs = (await subsRes.json()) as {
      items: Array<{ planId: string; active: boolean }>;
    };
    expect(
      subs.items.some((sub) => sub.planId === planId && sub.active),
    ).toBeTruthy();

    const invoicesRes = await request.get(
      'http://127.0.0.1:8110/payment-requests',
      { params: { did: ownerDid }, headers: { authorization: `Bearer ${ownerToken}` } },
    );
    const invoices = (await invoicesRes.json()) as {
      items: Array<{ id: string; amount: number }>;
    };
    expect(
      invoices.items.some(
        (invoice) => invoice.id === requestId && invoice.amount === 99,
      ),
    ).toBeTruthy();
  });

  test('discovers the campaign and opens the support screen', async ({
    page,
  }) => {
    const campaignId = process.env.E2E_LIVE_CAMPAIGN_ID;
    const campaignTitle = process.env.E2E_LIVE_CAMPAIGN_TITLE;
    if (!campaignId || !campaignTitle) {
      throw new Error('live campaign fixture is missing');
    }

    await unlockWallet(page, '/funding');
    await page.getByLabel('Search campaigns').fill(campaignTitle);
    await page.getByText(campaignTitle).first().click();

    await expect(page.getByText('Verified Raised')).toBeVisible();
    await expect(page.getByText(/Backers:/)).toBeVisible();
    await page.getByText('Support this project').click();
    await expect(page.getByText(`Support ${campaignTitle}`)).toBeVisible();
  });

  test('opens the billing screen', async ({ page }) => {
    await unlockWallet(page, '/profile/billing');
    await expect(page.getByText('Plans & Billing')).toBeVisible();
    await expect(page.getByText('Free', { exact: false }).first()).toBeVisible();
  });
});
