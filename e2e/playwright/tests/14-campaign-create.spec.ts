import { expect, test } from '@playwright/test';
import { unlockWallet } from '../helpers';

test.describe('campaign creation', () => {
  test.skip(
    process.env.E2E_MODE !== 'live',
    'requires the IDIF backend and the E2E demo-plan hook',
  );

  test('creates a reward campaign after activating a plan', async ({
    page,
    request,
  }) => {
    const title = `E2E Created Campaign ${Date.now().toString(36)}`;

    // Activate a subscription through the E2E-only billing hook.
    await unlockWallet(page, '/profile/billing');
    await page.getByTestId('demo-activate-plan').click();
    // The click starts an async payment + subscription anchor; wait for the
    // active-plan state, not just the plan card, before opening the wizard.
    await expect(page.getByText(/Active until/).first()).toBeVisible({
      timeout: 30_000,
    });

    await unlockWallet(page, '/funding/create');
    await page
      .getByPlaceholder('e.g. AquaLoop atmospheric water harvester build')
      .fill(title);
    await page.getByText('Continue', { exact: true }).click();

    // Step 2 keeps the default goal/address.
    await page.getByText('Continue', { exact: true }).click();

    // Step 3 needs a >=50 character story.
    await page
      .getByPlaceholder(
        "What makes this project unique, what you've built, and why you need capital…",
      )
      .fill(
        'Playwright creates this campaign to verify the full live creation path, including the plan gate, wizard, risk acknowledgement and IDIF projection.',
      );
    await page.getByText('Continue', { exact: true }).click();

    // Step 4 needs at least one milestone within the goal.
    await page.getByPlaceholder('Milestone title (e.g. Prototype)').fill('Prototype');
    await page.getByPlaceholder('Amount in BIG').fill('1000');
    await page.getByText('Add milestone', { exact: true }).click();
    await page.getByText('Review & Submit').click();

    const risk = page.getByText('I understand, continue');
    const confirm = page.getByText('Confirm & Anchor');
    await expect(risk.or(confirm)).toBeVisible({ timeout: 10_000 });
    if (await risk.isVisible().catch(() => false)) await risk.click();
    await expect(confirm).toBeVisible({ timeout: 10_000 });
    await confirm.click();

    await expect(page.getByText('Campaign published to the ledger.')).toBeVisible({
      timeout: 30_000,
    });

    const res = await request.get('http://127.0.0.1:8110/campaigns', {
      params: { q: title },
    });
    expect(res.ok()).toBeTruthy();
    const body = (await res.json()) as { items?: Array<{ title: string }> };
    expect(body.items?.some((campaign) => campaign.title === title)).toBeTruthy();
  });
});
