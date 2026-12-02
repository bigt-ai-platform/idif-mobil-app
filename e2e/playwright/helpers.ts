import path from 'node:path';
import { chromium, expect, type Page } from '@playwright/test';

export const E2E_WALLET_PASSWORD =
  process.env.E2E_WALLET_PASSWORD ?? 'idif-e2e-password';


/** Base URL shared by global setup and tests. */
export function appUrl(): string {
  return (
    process.env.APP_URL ??
    `http://127.0.0.1:${process.env.WEB_PORT ?? 19006}`
  );
}

/** Walk the first-run onboarding + registration flow. */
export async function registerAccount(
  page: Page,
  identity: { name?: string; email?: string; handle?: string } = {},
): Promise<void> {
  // The first Chromium load after a fresh export can be slow; retry the
  // document instead of treating a not-yet-hydrated page as missing UI. Some
  // runs land on the sign-in screen when onboarding was already seen.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    await page.goto('/');
    // The app shows an "Opening vault..." splash while auth/wallet state
    // hydrates; wait for the first actionable screen, then reload only if the
    // hydration never completes.
    await page
      .waitForFunction(
        () => {
          const text = document.body.innerText;
          return (
            text.includes('Skip') ||
            text.includes('Create Account') ||
            text.includes('Create a wallet key on this device')
          );
        },
        { timeout: 30_000 },
      )
      .catch(() => undefined);
    if (
      (await page.getByText('Skip', { exact: true }).count()) ||
      (await page.getByText('Create Account', { exact: true }).count()) ||
      (await page.getByText('Create a wallet key on this device').count())
    ) {
      break;
    }
  }
  const skip = page.getByText('Skip', { exact: true });
  if (await skip.count()) {
    await skip.click({ timeout: 90_000 });
  }
  if (!(await page.getByText('Create Account', { exact: true }).count())) {
    const createKey = page.getByText('Create a wallet key on this device');
    if (await createKey.count()) {
      await createKey.click({ timeout: 90_000 });
    }
  }
  if (!(await page.getByText('Create Account', { exact: true }).count())) {
    console.log(
      'E2E onboarding body:',
      (await page.locator('body').innerText()).replace(/\n+/g, ' | ').slice(0, 500),
    );
  }
  await page.getByText('Create Account', { exact: true }).click({ timeout: 90_000 });

  await page.getByPlaceholder('Your full name').fill(identity.name ?? 'E2E User');
  await page.getByPlaceholder('you@example.com').fill(identity.email ?? 'e2e@example.com');
  await page.getByPlaceholder('your.handle').fill(identity.handle ?? 'e2e.user');

  await page.getByText('I am 18 years of age or older').click();
  await page.getByText(/I agree to the Terms of Service/).click();
  await page.getByText('Next: Wallet key').click();

  await page.getByText('Create wallet key').click();
  await expect(page.getByText(/did:key:/).first()).toBeVisible();
  await page.getByText('Continue to confirmation').click();
  await page.getByText('Complete & open IDIF').click();

  await expect(page.getByText('Dashboard').first()).toBeVisible({
    timeout: 20_000,
  });
}

/** Create the local dual-key wallet file used for signing. */
export async function createWalletFile(page: Page): Promise<void> {
  await page.goto('/wallet-keys');
  await page.getByPlaceholder('At least 6 characters').fill(E2E_WALLET_PASSWORD);
  await page.getByPlaceholder('Confirm wallet password').fill(E2E_WALLET_PASSWORD);
  await page.getByText('Create wallet', { exact: true }).click();
  await expect(page.getByText('Wallet unlocked')).toBeVisible({
    timeout: 30_000,
  });
}

/**
 * Hydration locks the wallet file on every new page load. Unlock it through
 * the real UI with the E2E wallet password.
 */
export async function unlockWallet(page: Page, returnTo?: string): Promise<void> {
  const query = returnTo ? `?returnTo=${encodeURIComponent(returnTo)}` : '';
  await page.goto(`/wallet-locked${query}`);
  await page.getByPlaceholder('Wallet password').fill(E2E_WALLET_PASSWORD);
  await page.getByText('Unlock with password', { exact: true }).click();
  if (returnTo) {
    const target = new URL(returnTo, 'http://localhost');
    await page.waitForURL(
      (url) => url.pathname === target.pathname && url.search === target.search,
      { timeout: 20_000 },
    );
  } else {
    await page.waitForURL(/\/profile/, { timeout: 20_000 });
  }
  await expect(page.getByText('Wallet key unlocked')).toBeVisible({
    timeout: 20_000,
  });
}

export async function goTab(page: Page, name: RegExp): Promise<void> {
  await page.getByRole('tab', { name }).click();
}

/**
 * Walk the publish wizard to the final review screen (wallet must already be
 * unlocked). Used by the publish and retry specs.
 */
export async function publishToReview(
  page: Page,
  title: string,
  description = 'A deterministic end-to-end proof used by the Playwright suite.',
): Promise<void> {
  await goTab(page, /Publish/i);

  const chooserPromise = page.waitForEvent('filechooser');
  await page.getByText('Browse Files', { exact: true }).click();
  const chooser = await chooserPromise;
  await chooser.setFiles(path.resolve(__dirname, '../fixtures/proof.txt'));
  await expect(page.getByText('Encrypted & Ready').first()).toBeVisible({
    timeout: 20_000,
  });

  await page.getByText('Continue', { exact: true }).last().click();
  await page
    .getByPlaceholder('Give your idea a clear, descriptive name')
    .fill(title);
  await page
    .getByPlaceholder('Describe your work, its purpose, and what makes it unique.')
    .fill(description);
  await page.getByText('Ideas', { exact: true }).first().click();
  await page.getByText('Continue to Step 3: Protection').click();

  await page.getByText('Copyright Protection', { exact: true }).click();
  await page.getByText('Continue to Step 4: Review').click();
  // Match only the digest label inside the fingerprint box; the surrounding
  // card also renders a "Combined SHA-256 Digest" heading.
  await expect(page.getByText(/^SHA-256 Digest$/)).toBeVisible();
}

/** Publish an idea and return its new `ipId` from the success URL. */
export async function publishIdea(page: Page, title: string): Promise<string> {
  await unlockWallet(page);
  await publishToReview(page, title);
  await page.getByText(/I confirm that I am the sole inventor/).click();
  await page.getByText(/Publish to Ledger/).click();
  await page.getByText('Continue to wallet unlock', { exact: true }).click();
  await page.waitForURL(/\/publish\/success/, { timeout: 30_000 });
  const ipId = new URL(page.url()).searchParams.get('ipId');
  if (!ipId) throw new Error('publish success URL has no ipId');
  return ipId;
}

/** Current dai session token stored by the web build (AsyncStorage → localStorage). */
export async function sessionToken(page: Page): Promise<string | null> {
  return page.evaluate(() => window.localStorage.getItem('idif_session_token'));
}

export async function launchBrowser(): Promise<Awaited<ReturnType<typeof chromium.launch>>> {
  return chromium.launch({ headless: process.env.HEADED !== '1' });
}
