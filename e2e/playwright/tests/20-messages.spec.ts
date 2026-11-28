import { expect, test } from '@playwright/test';
import { publishIdea, unlockWallet } from '../helpers';

test.describe('project chat', () => {
  test.skip(
    process.env.E2E_MODE !== 'live',
    'requires the live social graph',
  );

  test('sends a signed group message', async ({ page }) => {
    const title = `E2E Chat Project ${Date.now().toString(36)}`;
    await publishIdea(page, title);

    // The chat projection can lag the group record by one sync; reload the
    // screen until the new project group appears.
    await expect(async () => {
      await unlockWallet(page, '/messages');
      await expect(page.getByText(title).first()).toBeVisible({ timeout: 5_000 });
    }).toPass({ timeout: 30_000 });
    await page.getByText(title).first().click();
    await page.getByTestId('message-input').fill('Hello from the project group.');
    await expect(page.getByTestId('message-input')).toHaveValue(
      'Hello from the project group.',
    );
    await expect(page.getByTestId('message-send')).toBeEnabled();
    await page.getByTestId('message-send').click();

    await expect(page.getByText('Hello from the project group.')).toBeVisible({
      timeout: 20_000,
    });
  });
});
