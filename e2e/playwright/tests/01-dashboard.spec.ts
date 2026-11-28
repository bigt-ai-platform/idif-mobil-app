import { expect, test } from '@playwright/test';

test.describe('dashboard', () => {
  test('authenticated launch shows the dashboard and all tabs', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('Dashboard').first()).toBeVisible();
    await expect(page.getByText(/Good (morning|afternoon|evening)/)).toBeVisible();

    for (const tab of [/Dashboard/i, /Projects/i, /Publish/i, /Funding/i, /Profile/i]) {
      await expect(page.getByRole('tab', { name: tab })).toBeVisible();
    }
  });

  test('notifications bell opens the real notifications screen', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Notifications', exact: true }).click();
    await expect(page.getByText('Notifications').first()).toBeVisible();
    await expect(page.getByText('All', { exact: true })).toBeVisible();
    if (process.env.E2E_MODE !== 'live') {
      await expect(page.getByText('Mark all read')).toBeVisible();
    }
  });
});
