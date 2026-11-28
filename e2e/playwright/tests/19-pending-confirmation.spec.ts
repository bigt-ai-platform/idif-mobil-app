import { randomBytes } from 'node:crypto';
import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import { didFromSeed } from '../../../services/backend/did';
import { publishIdea, unlockWallet } from '../helpers';

// Run against a local IDIF instance with the relay disabled. The test plays
// the relay only after the pending screen has actually been observed.
test.skip(process.env.E2E_MODE !== 'live' || process.env.IDIF_AUTO_CONFIRM !== '0', 'requires manual confirmation');
const backend = process.env.EXPO_PUBLIC_IDIF_URL;

async function confirm(request: APIRequestContext, txid: string) {
  const response = await request.post(`${backend}/events/${txid}/confirm`, {
    headers: { 'x-idif-confirm-token': process.env.IDIF_CONFIRM_TOKEN ?? 'local-dev-idif-confirm' },
  });
  expect(await response.json()).toEqual({ ok: true, confirmed: true });
}

async function submit(page: Page, button: string) {
  const response = page.waitForResponse(res => res.url() === `${backend}/events` && res.request().method() === 'POST');
  await page.getByText(button, { exact: true }).last().click();
  const body = await (await response).json();
  expect(body.status).toBe('pending');
  return body.txid as string;
}

test('checkout waits for its subscription transaction', async ({ page, request }) => {
  await unlockWallet(page, '/profile/billing/subscribe?planId=Freelancer&period=yearly');
  await page.getByText('Continue to Payment').click();
  await page.getByPlaceholder('0x... or SIM-...').fill(`E2E-${randomBytes(16).toString('hex')}`);
  const txid = await submit(page, 'Verify & Activate');
  await expect(page.getByText('Subscription submitted')).toBeVisible();
  await expect(page.getByText('Subscription Activated!')).toHaveCount(0);
  await confirm(request, txid);
  await expect(page.getByText('Subscription Activated!')).toBeVisible();
});

test('license waits for its grant transaction', async ({ page, request }) => {
  const ipId = await publishIdea(page, `Pending ${Date.now()}`);
  const registration = new URL(page.url()).searchParams.get('ipTxid');
  expect(registration).toBeTruthy();
  expect((await request.get(`${backend}/ip/${ipId}/certificate`)).status()).toBe(404);
  await confirm(request, registration!);
  await unlockWallet(page, `/ip/${ipId}/license`);
  await page.getByTestId('licensee-did-input').fill(didFromSeed(randomBytes(32)));
  await page.getByText('Review license').click();
  page.once('dialog', dialog => dialog.accept());
  const txid = await submit(page, 'Grant license');
  await expect(page.getByText('License submitted')).toBeVisible();
  await expect(page.getByText('License Granted')).toHaveCount(0);
  await confirm(request, txid);
  await expect(page.getByText('License Granted')).toBeVisible();
});
