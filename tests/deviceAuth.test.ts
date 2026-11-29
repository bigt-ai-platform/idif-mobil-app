import * as LocalAuthentication from 'expo-local-authentication';
import { authenticateDevice } from '@/services/deviceAuth';

jest.mock('expo-local-authentication', () => ({
  SecurityLevel: { NONE: 0, SECRET: 1, BIOMETRIC_WEAK: 2, BIOMETRIC_STRONG: 3 },
  getEnrolledLevelAsync: jest.fn(),
  authenticateAsync: jest.fn(),
}));

jest.mock('@/store/settingsStore', () => ({
  useSettingsStore: { getState: () => ({ smartIdEnabled: true }) },
}));

const localAuth = LocalAuthentication as unknown as {
  getEnrolledLevelAsync: jest.Mock;
  authenticateAsync: jest.Mock;
};

const originalE2E = process.env.EXPO_PUBLIC_E2E;

describe('authenticateDevice', () => {
  beforeEach(() => {
    localAuth.getEnrolledLevelAsync.mockReset();
    localAuth.authenticateAsync.mockReset();
    delete process.env.EXPO_PUBLIC_E2E;
  });

  afterAll(() => {
    if (originalE2E === undefined) {
      delete process.env.EXPO_PUBLIC_E2E;
    } else {
      process.env.EXPO_PUBLIC_E2E = originalE2E;
    }
  });

  it('skips the OS prompt for E2E builds', async () => {
    process.env.EXPO_PUBLIC_E2E = '1';

    await expect(authenticateDevice('unlock')).resolves.toBe(true);
    expect(localAuth.getEnrolledLevelAsync).not.toHaveBeenCalled();
    expect(localAuth.authenticateAsync).not.toHaveBeenCalled();
  });

  it('only skips the prompt when the device has no secure lock', async () => {
    localAuth.getEnrolledLevelAsync.mockResolvedValue(
      LocalAuthentication.SecurityLevel.NONE,
    );
    await expect(authenticateDevice('unlock')).resolves.toBe(true);
    expect(localAuth.authenticateAsync).not.toHaveBeenCalled();
  });

  it('prompts for a PIN/pattern when biometrics are not enrolled', async () => {
    localAuth.getEnrolledLevelAsync.mockResolvedValue(
      LocalAuthentication.SecurityLevel.SECRET,
    );
    localAuth.authenticateAsync.mockResolvedValue({ success: true });
    await expect(authenticateDevice('unlock')).resolves.toBe(true);
    expect(localAuth.authenticateAsync).toHaveBeenCalledWith(
      expect.objectContaining({ disableDeviceFallback: false }),
    );
  });

  it('fails closed when the credential prompt is cancelled', async () => {
    localAuth.getEnrolledLevelAsync.mockResolvedValue(
      LocalAuthentication.SecurityLevel.BIOMETRIC_STRONG,
    );
    localAuth.authenticateAsync.mockResolvedValue({ success: false });
    await expect(authenticateDevice('unlock')).resolves.toBe(false);
  });
});
