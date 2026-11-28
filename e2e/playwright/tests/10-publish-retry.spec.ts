import { expect, test } from '@playwright/test';
import { publishToReview, unlockWallet } from '../helpers';

test.describe('publish retry', () => {
  test.skip(
    process.env.E2E_MODE !== 'live' || process.env.E2E_STACK === 'dai',
    'requires the live IDIF backend and chain anchoring',
  );

  test('retries a failed anchor and stores exactly one registration', async ({
    page,
    request,
  }) => {
    const title = `E2E Retry Proof ${Date.now().toString(36)}`;
    await unlockWallet(page);
    await publishToReview(page, title);

    let attempts = 0;
    let failNext = true;
    await page.route('**/events', async (route) => {
      const body = route.request().postData() ?? '';
      if (body.includes('social.ip-register')) {
        attempts += 1;
        if (failNext) {
          failNext = false;
          return route.fulfill({
            status: 500,
            contentType: 'application/json',
            body: JSON.stringify({ error: 'injected anchor failure' }),
          });
        }
      }
      return route.continue();
    });

    await page.getByText(/I confirm that I am the sole inventor/).click();
    await page.getByText(/Publish to Ledger/).click();
    await page.getByText('Continue to wallet unlock', { exact: true }).click();
    await expect.poll(() => attempts).toBe(1);

    // Retry from the same review screen; the draft has no persisted
    // registration yet, so this creates exactly one backend record.
    await page.getByText(/Publish to Ledger/).click();
    await page.getByText('Continue to wallet unlock', { exact: true }).click();

    await expect(page.getByText('Record submitted')).toBeVisible({
      timeout: 20_000,
    });
    await expect.poll(() => attempts).toBe(2);

    const res = await request.get(
      `http://127.0.0.1:8110/ip?q=${encodeURIComponent(title)}`,
    );
    expect(res.ok()).toBeTruthy();
    const body = (await res.json()) as { items?: Array<{ title: string }> };
    expect(body.items?.filter((item) => item.title === title)).toHaveLength(1);
  });
});
