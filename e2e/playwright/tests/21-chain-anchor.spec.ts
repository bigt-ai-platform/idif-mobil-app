import { expect, test } from '@playwright/test';

test.describe('chain anchoring', () => {
  test.skip(
    process.env.E2E_MODE !== 'live' || process.env.E2E_STACK !== 'full',
    'requires the L1-SOCIAL relay used by the full stack',
  );

  test('drains and finalizes accepted records on L1-SOCIAL', async ({ request }) => {
    const idif = process.env.EXPO_PUBLIC_IDIF_URL ?? 'http://127.0.0.1:8110';
    const l1 = process.env.BIGT_AI_L1_URL ?? 'http://127.0.0.1:10091';
    const token = process.env.IDIF_CONFIRM_TOKEN ?? 'local-dev-idif-confirm';

    await expect
      .poll(
        async () => {
          const res = await request.get(`${idif}/chain/status`, {
            headers: { 'x-idif-confirm-token': token },
          });
          expect(res.ok()).toBe(true);
          const body = (await res.json()) as {
            enabled: boolean;
            pending: number;
            submitted: number;
            confirmed: number;
            errors: number;
          };
          expect(body.enabled).toBe(true);
          return {
            pending: body.pending,
            submitted: body.submitted,
            errors: body.errors,
            confirmed: body.confirmed,
          };
        },
        { timeout: 180_000, intervals: [2000, 3000, 5000] },
      )
      .toEqual({
        pending: 0,
        submitted: 0,
        errors: 0,
        confirmed: expect.any(Number),
      });

    // Verify finality from the node itself, not only the backend's counters.
    const txid = process.env.E2E_LIVE_PROJECT_TXID;
    const ownerToken = process.env.E2E_LIVE_OWNER_TOKEN;
    if (txid && ownerToken) {
      const state: {
        anchor: {
          chainTxid?: string | null;
          chainConfirmedAt?: string | null;
        } | null;
      } = { anchor: null };
      await expect
        .poll(
          async () => {
            const res = await request.get(`${idif}/events/${txid}`, {
              headers: { authorization: `Bearer ${ownerToken}` },
            });
            expect(res.ok()).toBe(true);
            const body = (await res.json()) as {
              chainTxid?: string | null;
              chainConfirmedAt?: string | null;
            };
            state.anchor = body.chainConfirmedAt ? body : null;
            return state.anchor;
          },
          { timeout: 180_000, intervals: [2000, 3000, 5000] },
        )
        .not.toBeNull();
      const anchor = state.anchor;
      if (!anchor) throw new Error('project was not chain-confirmed');

      expect(anchor.chainTxid).toMatch(/^[0-9a-f]{64}$/);
      const status = await request.post(`${l1}/getTransactionStatus`, {
        data: { txHash: anchor.chainTxid },
      });
      expect(status.ok()).toBe(true);
      const raw = (await status.json()) as { text?: string; status?: string };
      const body =
        typeof raw.text === 'string'
          ? (JSON.parse(raw.text) as { status?: string })
          : raw;
      expect(String(body.status).toUpperCase()).toBe('CONFIRMED');
    }
  });
});
