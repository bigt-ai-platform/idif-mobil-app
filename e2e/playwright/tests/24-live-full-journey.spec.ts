import { expect, test } from '@playwright/test';
import { goTab, publishIdea, unlockWallet } from '../helpers';

/**
 * End-to-end live journey on the full stack:
 * authenticated wallet → publish/create a project → projection → L1-SOCIAL
 * transaction confirmed by the node.
 */
test.describe('complete live journey', () => {
  test.skip(
    process.env.E2E_MODE !== 'live' || process.env.E2E_STACK !== 'full',
    'requires the full live stack (auth, idif, L1-SOCIAL)',
  );

  test('publishes a project and confirms its L1-SOCIAL anchor', async ({
    page,
    request,
  }) => {
    const idif = (process.env.EXPO_PUBLIC_IDIF_URL ?? 'http://127.0.0.1:8110').replace(
      /\/+$/,
      '',
    );
    const l1 = (process.env.BIGT_AI_L1_URL ?? 'http://127.0.0.1:10091').replace(
      /\/+$/,
      '',
    );

    // Registration is covered by global setup; its wallet file is what the
    // wallet screen and the balance query use.
    await unlockWallet(page, '/profile/wallet');
    await expect(page.getByText('L0 balance')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('L1 order balance')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText(/^1[1-9A-HJ-NP-Za-km-z]{25,}$/).first()).toBeVisible({
      timeout: 20_000,
    });

    const title = `E2E Complete ${Date.now().toString(36)}`;
    const ipId = await publishIdea(page, title);
    expect(ipId).toBeTruthy();

    // The success route is full-screen; return to the tab shell before
    // checking the Projects projection.
    await page.getByText('Back to dashboard', { exact: true }).click();
    await expect(page.getByText('Dashboard').first()).toBeVisible({ timeout: 20_000 });

    await retry<{ asset?: { chainTxid?: string | null; chainConfirmedAt?: string | null } }>(
      async () => {
        const res = await request.get(`${idif}/ip/${encodeURIComponent(ipId)}`);
        expect(res.ok(), `ip detail -> ${res.status()}`).toBeTruthy();
        return res.json();
      },
      180_000,
      (body) => Boolean(body.asset?.chainConfirmedAt),
    ).then((body) => {
      expect(body.asset?.chainTxid).toMatch(/^[0-9a-f]{64}$/);
    });

    // The UI projects the newly registered IP under Projects.
    await goTab(page, /Projects/i);
    await expect(page.getByText(title).first()).toBeVisible({ timeout: 40_000 });


    // Ask the SOCIAL node itself, not only the IDIF projection.
    const detail = (await (
      await request.get(`${idif}/ip/${encodeURIComponent(ipId)}`)
    ).json()) as { asset: { chainTxid: string } };
    const status = await request.post(`${l1}/getTransactionStatus`, {
      data: { txHash: detail.asset.chainTxid },
    });
    expect(status.ok(), `getTransactionStatus -> ${status.status()}`).toBeTruthy();
    const raw = (await status.json()) as { text?: string; status?: string };
    const parsed =
      typeof raw.text === 'string'
        ? (JSON.parse(raw.text) as { status?: string })
        : raw;
    expect(String(parsed.status).toUpperCase()).toBe('CONFIRMED');
  });
});

async function retry<T>(
  fn: () => Promise<T>,
  timeoutMs: number,
  done: (value: T) => boolean,
): Promise<T> {
  const deadline = Date.now() + timeoutMs;
  let last: T | undefined;
  while (Date.now() < deadline) {
    last = await fn();
    if (done(last)) return last;
    await new Promise((resolve) => setTimeout(resolve, 3000));
  }
  throw new Error(`timed out after ${Math.round(timeoutMs / 1000)}s waiting for chain confirmation`);
}
