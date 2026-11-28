import appJson from '../app.json';

const resolveConfig = require('../app.config.js') as (input: {
  config?: unknown;
}) => {
  android: {
    permissions: string[];
    blockedPermissions: string[];
  };
  extra: { distribution: string };
};

const ENV_KEYS = [
  'EAS_BUILD_PROFILE',
  'EXPO_PUBLIC_APP_ENV',
  'EXPO_PUBLIC_BACKEND_MODE',
  'EXPO_PUBLIC_DISTRIBUTION',
  'EXPO_PUBLIC_E2E',
  'ALLOW_MOCK_RELEASE',
] as const;

describe('app.config.js build safety', () => {
  const original = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));

  beforeEach(() => {
    for (const key of ENV_KEYS) delete process.env[key];
  });

  afterAll(() => {
    for (const key of ENV_KEYS) {
      if (original[key] === undefined) delete process.env[key];
      else process.env[key] = original[key];
    }
  });

  it('drops REQUEST_INSTALL_PACKAGES from a Play build', () => {
    process.env.EXPO_PUBLIC_DISTRIBUTION = 'play';
    const config = resolveConfig({ config: appJson.expo });
    expect(config.android.permissions).not.toContain(
      'android.permission.REQUEST_INSTALL_PACKAGES',
    );
    expect(config.android.blockedPermissions).toContain(
      'android.permission.REQUEST_INSTALL_PACKAGES',
    );
    expect(config.extra.distribution).toBe('play');
  });

  it('keeps REQUEST_INSTALL_PACKAGES for the S3 APK build', () => {
    process.env.EXPO_PUBLIC_DISTRIBUTION = 'apk';
    const config = resolveConfig({ config: appJson.expo });
    expect(config.android.permissions).toContain(
      'android.permission.REQUEST_INSTALL_PACKAGES',
    );
    expect(config.android.blockedPermissions).not.toContain(
      'android.permission.REQUEST_INSTALL_PACKAGES',
    );
    expect(config.extra.distribution).toBe('apk');
  });

  it('refuses a production build that is not live', () => {
    process.env.EAS_BUILD_PROFILE = 'production';
    process.env.EXPO_PUBLIC_BACKEND_MODE = 'backend';
    expect(() => resolveConfig({ config: appJson.expo })).toThrow(/live/);
  });

  it('accepts a production live build', () => {
    process.env.EAS_BUILD_PROFILE = 'production';
    process.env.EXPO_PUBLIC_BACKEND_MODE = 'live';
    expect(() => resolveConfig({ config: appJson.expo })).not.toThrow();
  });

  it('refuses production E2E hooks', () => {
    process.env.EAS_BUILD_PROFILE = 'production';
    process.env.EXPO_PUBLIC_BACKEND_MODE = 'live';
    process.env.EXPO_PUBLIC_E2E = '1';
    expect(() => resolveConfig({ config: appJson.expo })).toThrow(/E2E/);
  });
});
