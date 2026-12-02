/**
 * A persisted developer toggle must not pause backend sync in a live release.
 */
jest.mock('@/services/backend/config', () => ({ isBackendLive: true }));
jest.mock('@/store/settingsStore', () => ({
  useSettingsStore: {
    getState: () => ({ demoDataEnabled: true }),
  },
}));
jest.mock('@/store/ledgerStore', () => ({
  useLedgerStore: {
    getState: () => ({
      records: [],
      replace: jest.fn(),
      setSyncState: jest.fn(),
    }),
  },
}));
jest.mock('@/services/backend/identity', () => ({
  ensureIdentity: jest.fn(),
}));
jest.mock(
  '@/services/backend/api',
  () => new Proxy({}, { get: () => jest.fn().mockResolvedValue([]) }),
);
jest.mock('@/services/backend/http', () => ({
  getJson: jest.fn().mockResolvedValue({ attestation: null }),
}));

describe('syncBackendState release guard', () => {
  const originalDev = (globalThis as { __DEV__?: boolean }).__DEV__;

  afterAll(() => {
    (globalThis as { __DEV__?: boolean }).__DEV__ = originalDev;
  });

  it('ignores demoDataEnabled in a live release and keeps syncing', async () => {
    (globalThis as { __DEV__?: boolean }).__DEV__ = false;

    const { syncBackendState } = require('@/services/backend/sync') as typeof import('@/services/backend/sync');
    const did = 'did:key:z6MkExample';

    // demoDataEnabled is true, but a live release must not pause sync: the
    // function completes a backend projection instead of returning null.
    await expect(syncBackendState(did)).resolves.toEqual({ did, records: 0 });
  });
});
