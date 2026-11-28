import { expect, test } from '@playwright/test';
import { goTab, unlockWallet } from '../helpers';

test.describe('profile', () => {
  test('edits and anchors a social.profile record', async ({ page }) => {
    await unlockWallet(page);
    await goTab(page, /Profile/i);
    await page.getByText('Edit profile', { exact: true }).click();

    await page.getByTestId('profile-name-input').fill('E2E Profile');
    await page.getByTestId('profile-skills-input').fill('Playwright, TypeScript');
    await page.getByTestId('profile-save-btn').click();

    await expect(page.getByText('Profile anchored to the ledger.')).toBeVisible({
      timeout: 20_000,
    });
    await expect(page.getByTestId('profile-name-input')).toHaveValue('E2E Profile');
  });

  test('person search opens a real profile screen', async ({ page }) => {
    await page.goto('/');
    await goTab(page, /Profile/i);
    await page.getByText('People', { exact: true }).click();
    await expect(page.getByText('Peer Directory')).toBeVisible();

    await page.getByText('View profile').first().click();
    await expect(page.getByText('Profile').first()).toBeVisible();
    await expect(page.getByText(/public claims/i)).toBeVisible();
    await expect(page.getByText(/SKILLS/i)).toBeVisible();
  });
});
