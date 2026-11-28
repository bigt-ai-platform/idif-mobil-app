import { expect, test } from '@playwright/test';
import { goTab, unlockWallet } from '../helpers';

test.describe('project applications', () => {
  test('submits a project application', async ({ page }) => {
    const live = process.env.E2E_MODE === 'live';
    const title =
      (live ? process.env.E2E_LIVE_PROJECT_TITLE : undefined) ??
      'AquaLoop prototype build';

    const projectId = process.env.E2E_LIVE_PROJECT_ID ?? '';
    if (live) {
      // "My Projects" only lists workspaces the signed-in DID owns or joined,
      // so open the seeded project directly by id. Unlocking with returnTo
      // keeps the wallet open across that navigation.
      await unlockWallet(page, `/projects/${projectId}`);
    } else {
      await unlockWallet(page);
      await goTab(page, /Projects/i);
      await page.getByText(title, { exact: false }).first().click();
    }

    await expect(page.getByTestId('apply-project-btn')).toBeVisible();
    await page.getByTestId('apply-project-btn').click();

    await page
      .getByTestId('apply-pitch-input')
      .fill('Playwright applicant: I can help with the grid integration tests.');
    await page.getByTestId('apply-submit-btn').click();

    await expect(
      page.getByText('Application anchored to the project ledger.'),
    ).toBeVisible({ timeout: 20_000 });
  });
});
