/**
 * Dynamic Expo config.
 *
 * Keeps `app.json` as the source of truth, but lets release builds inject a
 * monotonically increasing Android versionCode and semantic version:
 *
 *   APP_VERSION=1.2.3 APP_VERSION_CODE=1002003 npx expo prebuild -p android
 *   ./deploy.apk.sh --release
 *
 * `EXPO_PUBLIC_APP_ENV` selects the OTA channel the APK upgrades from
 * (production | preview), mirroring the wallet/dai release trains.
 */
const base = require('./app.json');

module.exports = ({ config } = {}) => {
  const root = config ?? base.expo;
  const version = process.env.APP_VERSION || root.version;
  const versionCode = Number(
    process.env.APP_VERSION_CODE || root.android?.versionCode || 1,
  );
  if (!Number.isInteger(versionCode) || versionCode <= 0) {
    throw new Error(`APP_VERSION_CODE must be a positive integer (got ${process.env.APP_VERSION_CODE})`);
  }

  // A production EAS build must talk to the live backend. Mock/demo builds are
  // allowed for internal distribution and local development only.
  const backendMode = (process.env.EXPO_PUBLIC_BACKEND_MODE ?? 'mock').toLowerCase();
  const isLive = ['live', 'backend', 'real'].includes(backendMode);
  if (process.env.EAS_BUILD_PROFILE === 'production' && !isLive) {
    throw new Error(
      `Production builds require EXPO_PUBLIC_BACKEND_MODE=live (got '${backendMode}').`,
    );
  }

  return {
    ...root,
    version,
    android: {
      ...root.android,
      versionCode,
    },
    extra: {
      ...(root.extra ?? {}),
      appEnv: process.env.EXPO_PUBLIC_APP_ENV || 'production',
      backendMode,
    },
  };
};
