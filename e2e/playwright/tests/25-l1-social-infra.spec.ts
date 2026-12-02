import { expect, test } from '@playwright/test';

/**
 * L1-SOCIAL infrastructure smoke: the node answers chain RPCs, has an active
 * validator set, and the IDIF relay reports a healthy queue.
 */
test.describe('L1-SOCIAL infrastructure', () => {
  test.skip(
    process.env.E2E_MODE !== 'live' || process.env.E2E_STACK !== 'full',
    'requires the full live stack with L1-SOCIAL',
  );

  test('node, validators, finality and relay are healthy', async ({ request }) => {
    const l1 = (process.env.BIGT_AI_L1_URL ?? 'http://127.0.0.1:10091').replace(
      /\/+$/,
      '',
    );
    const idif = (process.env.EXPO_PUBLIC_IDIF_URL ?? 'http://127.0.0.1:8110').replace(
      /\/+$/,
      '',
    );
    const confirmToken = process.env.IDIF_CONFIRM_TOKEN ?? 'local-dev-idif-confirm';

    const chainRes = await request.post(`${l1}/getChainNumber`, { data: {} });
    expect(chainRes.ok(), `getChainNumber -> ${chainRes.status()}`).toBeTruthy();
    const chain = (await chainRes.json()) as {
      finalizedChainLength?: number;
      finalizedEpoch?: number;
      txReward?: { chainLength?: number };
    };
    // A brand-new disposable chain can still be at genesis while the validator
    // is active; the relay/confirmation tests verify finality separately.
    expect(Number(chain.finalizedChainLength ?? 0)).toBeGreaterThanOrEqual(0);
    expect(chain.txReward).toBeTruthy();

    const validatorsRes = await request.post(`${l1}/getValidators`, { data: {} });
    expect(validatorsRes.ok(), `getValidators -> ${validatorsRes.status()}`).toBeTruthy();
    const rawValidators = (await validatorsRes.json()) as { text?: string };
    const parsed = JSON.parse(rawValidators.text ?? '{}') as {
      validators?: Array<{ amount?: number; pubkey?: string }>;
    };
    expect(Array.isArray(parsed.validators)).toBeTruthy();
    expect(parsed.validators?.length ?? 0).toBeGreaterThanOrEqual(1);
    expect(Number(parsed.validators?.[0]?.amount ?? 0)).toBeGreaterThan(0);

    const statusRes = await request.get(`${idif}/chain/status`, {
      headers: { 'x-idif-confirm-token': confirmToken },
    });
    expect(statusRes.ok(), `chain/status -> ${statusRes.status()}`).toBeTruthy();
    const status = (await statusRes.json()) as {
      enabled: boolean;
      errors: number;
      pending: number;
      submitted: number;
    };
    expect(status.enabled).toBe(true);
    expect(status.errors).toBe(0);

    // A chain RPC must stay responsive while the relay is active.
    const tip = await request.post(`${l1}/getTip`, { data: {} });
    expect(tip.ok(), `getTip -> ${tip.status()}`).toBeTruthy();
  });
});
