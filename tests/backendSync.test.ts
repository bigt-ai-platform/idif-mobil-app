/* eslint-disable @typescript-eslint/no-require-imports -- jest.resetModules needs require() after setting the live-mode env */
/**
 * Verifies the backend → ledger projection bridge maps feed-api DTOs into the
 * exact `SignedRecord` payloads the existing screens already render.
 */
let useLedgerStore: typeof import('@/store/ledgerStore').useLedgerStore;
let syncBackendState: typeof import('@/services/backend/sync').syncBackendState;

jest.mock('expo-secure-store', () => {
  const store = new Map<string, string>();
  return {
    getItemAsync: jest.fn(async (key: string) => store.get(key) ?? null),
    setItemAsync: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
    }),
    deleteItemAsync: jest.fn(async (key: string) => {
      store.delete(key);
    }),
    __store: store,
  };
});

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const DID = 'did:key:z6MkwVDfCg9LbbY6xjH3EZk8YSFQZujV5Y4y1ZWeER9tDiN3';
const OTHER = 'did:key:z6Mkg3e4f5a6b7c8d9e0f1a2b3c4d5e6f7g8h9i';
const IP_ID = 'a'.repeat(32);
const GROUP_ID = 'b'.repeat(64);
const CAMPAIGN_ID = 'c'.repeat(32);
const NOW = Date.now();

function json(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

describe('syncBackendState', () => {
  beforeAll(() => {
    process.env.EXPO_PUBLIC_BACKEND_MODE = 'live';
    jest.resetModules();
    useLedgerStore = require('@/store/ledgerStore').useLedgerStore;
    syncBackendState = require('@/services/backend/sync').syncBackendState;
    const secure = require('expo-secure-store') as unknown as { __store: Map<string, string> };
    secure.__store.set(
      'idif-identity-seed',
      Array.from(new Uint8Array(32).fill(9))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join(''),
    );
  });

  beforeEach(() => {
    const asset = {
      ipId: IP_ID,
      owner: DID,
      ipKind: 'patent',
      title: 'AquaLoop',
      docCid: 'd'.repeat(64),
      docHash: 'd'.repeat(64),
      abstractCid: null,
      authors: [DID],
      license: 'proprietary',
      jurisdictions: ['US', 'EP'],
      status: 'registered',
      txid: '1'.repeat(64),
      ts: NOW,
    };
    const project = {
      projectId: GROUP_ID,
      owner: DID,
      title: 'AquaLoop prototype',
      stage: 'prototype',
      summaryCid: null,
      ipId: IP_ID,
      roles: { [OTHER]: 'contributor' },
      status: 'active',
      txid: '2'.repeat(64),
      ts: NOW,
    };
    const campaign = {
      campaignId: CAMPAIGN_ID,
      owner: DID,
      groupId: GROUP_ID,
      title: 'Build AquaLoop',
      campaignModel: 'reward',
      goal: 120000,
      currency: 'BIG',
      valueUsd: 60000,
      deadline: NOW + 30 * 86400000,
      status: 'open',
      raised: 5000,
      backers: 1,
      txid: '3'.repeat(64),
      ts: NOW,
    };
    const pledge = {
      campaignId: CAMPAIGN_ID,
      backer: DID,
      amount: 5000,
      currency: 'BIG',
      txRef: 'tx-ref',
      anon: false,
      status: 'settled',
      ts: NOW,
    };

    globalThis.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/challenge')) return json({ nonce: 'ab'.repeat(32), expiresAt: NOW + 60000, token: 'c' });
      if (url.includes('/verify')) {
        const payload = btoa(JSON.stringify({ did: DID, iat: NOW }))
          .replace(/\+/g, '-')
          .replace(/\//g, '_')
          .replace(/=+$/, '');
        return json({ success: true, did: DID, token: `${payload}.hmac` });
      }
      if (url.includes(`/ip/${IP_ID}`)) {
        return json({ asset, licenses: [], transfer: null });
      }
      if (url.includes('/ip?')) return json({ items: [asset] });
      if (url.includes(`/projects/${GROUP_ID}`)) {
        return json({
          project,
          worklogs: [
            {
              id: 'w'.repeat(64),
              projectId: GROUP_ID,
              contributor: OTHER,
              hours: 6.5,
              description: 'CAD v2',
              periodStart: '2026-10-01',
              periodEnd: '2026-10-08',
              status: 'settled',
              ts: NOW,
            },
          ],
          payouts: [
            {
              id: 'p'.repeat(64),
              projectId: GROUP_ID,
              payer: DID,
              payee: OTHER,
              amount: 390,
              currency: 'BIG',
              txRef: 'tx-ref',
              worklogIds: ['w'.repeat(64)],
              status: 'settled',
              ts: NOW,
            },
          ],
          applications: [],
        });
      }
      if (url.includes('/projects?')) return json({ items: [project] });
      if (url.includes(`/campaigns/${CAMPAIGN_ID}`)) {
        return json({ campaign, milestones: [], updates: [], pledges: [pledge] });
      }
      if (url.includes('/campaigns?')) return json({ items: [campaign] });
      if (url.includes('/pledges?')) return json({ items: [pledge] });
      if (url.includes('/plans')) {
        return json({
          items: [
            {
              planId: 'plan-1',
              publisher: DID,
              tier: 'Business',
              priceMonthly: 250,
              priceYearly: 2700,
              currency: 'USD',
              status: 'active',
              txid: '4'.repeat(64),
              ts: NOW,
            },
          ],
        });
      }
      if (url.includes('/subscriptions?')) {
        return json({
          items: [
            {
              planId: 'plan-1',
              subscriber: DID,
              periodEnd: new Date(NOW + 30 * 86400000).toISOString(),
              txRef: 'tx-ref',
              status: 'active',
              active: true,
              ts: NOW,
            },
          ],
        });
      }
      if (url.includes('/payment-requests?')) {
        return json({
          items: [
            {
              id: 'r'.repeat(32),
              issuer: OTHER,
              payer: DID,
              amount: 99,
              currency: 'BIG',
              description: 'Invoice',
              due: new Date(NOW + 86400000).toISOString(),
              status: 'open',
              txid: '5'.repeat(64),
              ts: NOW,
            },
          ],
        });
      }
      if (url.includes('/kyc?')) {
        return json({
          attestation: {
            owner: DID,
            tier: 'basic',
            issuer: 'did:web:kyc.partner',
            expiresAt: NOW + 86400000,
            attestationHash: 'e'.repeat(64),
            status: 'active',
            txid: '6'.repeat(64),
            ts: NOW,
          },
        });
      }
      return json({ error: `unexpected ${url}` }, 404);
    }) as unknown as typeof fetch;
  });

  it('asks the server for the caller-owned page instead of filtering 200 records', async () => {
    await syncBackendState();
    const calls = (globalThis.fetch as jest.Mock).mock.calls.map((call) =>
      String(call[0]),
    );
    expect(calls.some((url) => url.includes('/ip?') && url.includes('mine=1'))).toBe(
      true,
    );
    expect(
      calls.some((url) => url.includes('/projects?') && url.includes('mine=1')),
    ).toBe(true);
    expect(
      calls.some((url) => url.includes('/campaigns?') && url.includes('mine=1')),
    ).toBe(true);
  });

  it('maps backend DTOs into the ledger projection shapes', async () => {
    await syncBackendState();    const records = useLedgerStore.getState().records;
    const byType = (type: string) => records.filter((r) => r.type === type);

    expect(byType('ip-register')[0].payload).toMatchObject({
      ipId: IP_ID,
      title: 'AquaLoop',
      kind: 'patent',
      authors: [DID],
      license: 'proprietary',
      jurisdictions: ['US', 'EP'],
    });
    expect(byType('project')[0].payload).toMatchObject({
      groupId: GROUP_ID,
      title: 'AquaLoop prototype',
      ipId: IP_ID,
      stage: 'prototype',
    });
    expect(byType('group-invite')[0].payload).toMatchObject({
      groupId: GROUP_ID,
      inviteeDid: OTHER,
      status: 'accepted',
      role: 'Contributor',
    });
    expect(byType('worklog')[0].payload).toMatchObject({
      hours: 6.5,
      memberDid: OTHER,
      status: 'settled',
    });
    expect(byType('payout')[0].payload).toMatchObject({
      toDid: OTHER,
      amount: 390,
      settlementVerified: true,
    });
    expect(byType('campaign')[0].payload).toMatchObject({
      campaignId: CAMPAIGN_ID,
      projectId: GROUP_ID,
      model: 'reward',
      goal: 120000,
      status: 'open',
    });
    expect(byType('pledge')[0].payload).toMatchObject({
      campaignId: CAMPAIGN_ID,
      amount: 5000,
      settlementVerified: true,
    });
    expect(byType('subscription')[0].payload).toMatchObject({
      subscriber: DID,
      tier: 'Business',
      status: 'active',
    });
    expect(byType('kyc-attestation')[0].payload).toMatchObject({
      tier: 'basic',
      attestationHash: 'e'.repeat(64),
    });
    expect(byType('payment-request')[0].payload).toMatchObject({
      requestId: 'r'.repeat(32),
      amount: 99,
      to: DID,
      status: 'open',
    });
  });

  it('keeps the last good detail records when a detail read fails', async () => {
    await syncBackendState();
    const before = useLedgerStore.getState().records;
    const worklogTxid = before.find((record) => record.type === 'worklog')?.txid;
    expect(worklogTxid).toBeDefined();

    const baseFetch = globalThis.fetch;
    globalThis.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes(`/projects/${GROUP_ID}`)) {
        return json({ error: 'projection unavailable' }, 503);
      }
      return baseFetch(input, init);
    }) as unknown as typeof fetch;

    await syncBackendState();
    const after = useLedgerStore.getState().records;
    const byType = (type: string) => after.filter((record) => record.type === type);

    // The project itself is refreshed; its previously known details survive.
    expect(byType('project')).toHaveLength(1);
    expect(byType('worklog').some((record) => record.txid === worklogTxid)).toBe(true);
    expect(byType('payout')).toHaveLength(1);
  });
});
