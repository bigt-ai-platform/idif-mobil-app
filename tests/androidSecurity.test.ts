/**
 * The Android security plugin must only whitelist loopback cleartext traffic
 * for development builds. Production prebuilds stay HTTPS-only.
 */
const plugin = require('../plugins/withAndroidSecurity');

describe('withAndroidSecurity build detection', () => {
  const saved = {
    profile: process.env.EAS_BUILD_PROFILE,
    appEnv: process.env.EXPO_PUBLIC_APP_ENV,
  };

  beforeEach(() => {
    delete process.env.EAS_BUILD_PROFILE;
    delete process.env.EXPO_PUBLIC_APP_ENV;
  });

  afterAll(() => {
    if (saved.profile === undefined) delete process.env.EAS_BUILD_PROFILE;
    else process.env.EAS_BUILD_PROFILE = saved.profile;
    if (saved.appEnv === undefined) delete process.env.EXPO_PUBLIC_APP_ENV;
    else process.env.EXPO_PUBLIC_APP_ENV = saved.appEnv;
  });

  it('treats an EAS production profile as production', () => {
    process.env.EAS_BUILD_PROFILE = 'production';
    expect(plugin.isProductionBuild()).toBe(true);
  });

  it('treats a production app environment as production', () => {
    process.env.EXPO_PUBLIC_APP_ENV = 'production';
    expect(plugin.isProductionBuild()).toBe(true);
  });

  it('keeps local development and preview builds non-production', () => {
    process.env.EAS_BUILD_PROFILE = 'development';
    process.env.EXPO_PUBLIC_APP_ENV = 'development';
    expect(plugin.isProductionBuild()).toBe(false);

    process.env.EAS_BUILD_PROFILE = 'preview';
    process.env.EXPO_PUBLIC_APP_ENV = 'preview';
    expect(plugin.isProductionBuild()).toBe(false);
  });
});
