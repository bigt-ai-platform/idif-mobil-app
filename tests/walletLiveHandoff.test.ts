/**
 * A live release must never fabricate a payment reference when no wallet app
 * can open the handoff link.
 */
jest.mock('@/store/settingsStore', () => ({
  useSettingsStore: {
    getState: () => ({ simulateFailure: false }),
  },
}));

import { Linking } from 'react-native';

describe('walletService in a live release', () => {
  const originalDev = (globalThis as { __DEV__?: boolean }).__DEV__;
  let openURL: jest.SpyInstance;

  beforeAll(() => {
    process.env.EXPO_PUBLIC_BACKEND_MODE = 'live';
    (globalThis as { __DEV__?: boolean }).__DEV__ = false;
    openURL = jest.spyOn(Linking, 'openURL');
  });

  afterAll(() => {
    openURL.mockRestore();
    (globalThis as { __DEV__?: boolean }).__DEV__ = originalDev;
    delete process.env.EXPO_PUBLIC_BACKEND_MODE;
  });

  it('returns a no-wallet error instead of a simulated reference', async () => {
    openURL.mockRejectedValueOnce(new Error('No activity found to handle URL'));

    const { walletService } = require('@/services/walletService') as typeof import('@/services/walletService');
    const result = await walletService.openWallet({
      address: 'bc1qexample',
      token: 'BIG',
      amount: 12,
      memo: 'Licence payment',
    });

    expect(result.opened).toBe(false);
    expect(result).not.toHaveProperty('simulated');
    expect(result).toEqual(
      expect.objectContaining({
        reason: 'no-wallet',
        payment: expect.objectContaining({ amount: 12 }),
      }),
    );
  });
});
