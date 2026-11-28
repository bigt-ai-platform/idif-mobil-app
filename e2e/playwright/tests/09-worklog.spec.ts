import { expect, test } from '@playwright/test';
import { unlockWallet } from '../helpers';

/**
 * Mock-only: the worklog screen needs at least one project the signed-in DID
 * owns or joined. Live accounts start empty; the live worklog path is covered
 * by the restored `social.worklog` projection and the publish/application
 * specs that create the project.
 */
test.describe('worklog', () => {
  test.skip(
    process.env.E2E_MODE === 'live',
    'a fresh live identity has no project; covered by publish/application',
  );

  test('logs work against a selected project', async ({ page }) => {
    await unlockWallet(page, '/worklog');

    const projects = page.locator('[data-testid^="worklog-project-"]');
    await expect(projects.first()).toBeVisible();
    await projects.first().click();

    await page
      .getByPlaceholder('What task or component did you complete?')
      .fill('Playwright worklog entry');
    await page.getByPlaceholder('e.g. 4.5').fill('2');
    await page.getByText('Sign & Submit Worklog').click();

    await expect(page.getByText('Worklog appended to ledger.')).toBeVisible({
      timeout: 20_000,
    });
  });
});
