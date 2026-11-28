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
  // allowed for internal distribution and local development only. Only the
  // exact value `live` is accepted: `backend`/`real` used to pass the guard but
  // still ran the mock stores, which shipped demo data to users.
  const backendMode = (process.env.EXPO_PUBLIC_BACKEND_MODE ?? 'mock').trim().toLowerCase();
  const isLive = backendMode === 'live';
  const productionChannel =
    process.env.EAS_BUILD_PROFILE === 'production' ||
    process.env.EXPO_PUBLIC_APP_ENV === 'production';
  if (productionChannel && !isLive) {
    throw new Error(
      `Production builds require EXPO_PUBLIC_BACKEND_MODE=live (got '${backendMode}').`,
    );
  }
  if (productionChannel && process.env.EXPO_PUBLIC_E2E === '1') {
    throw new Error('Production builds must not set EXPO_PUBLIC_E2E=1.');
  }
  if (productionChannel && !isLive && process.env.ALLOW_MOCK_RELEASE === '1') {
    throw new Error('Mock/demo builds must use a non-production channel.');
  }

  // Google Play forbids apps that install APKs from outside the store, so the
  // Play flavour (the default) drops the self-update permission. The S3 APK
  // channel sets EXPO_PUBLIC_DISTRIBUTION=apk and keeps it.
  const distribution =
    (process.env.EXPO_PUBLIC_DISTRIBUTION ?? 'play').trim().toLowerCase() === 'apk'
      ? 'apk'
      : 'play';
  const INSTALL_PACKAGES = 'android.permission.REQUEST_INSTALL_PACKAGES';
  const playBuild = distribution === 'play';
  const permissions = (root.android?.permissions ?? []).filter(
    (permission) => !(playBuild && permission === INSTALL_PACKAGES),
  );
  const blockedPermissions = [...(root.android?.blockedPermissions ?? [])];
  if (playBuild && !blockedPermissions.includes(INSTALL_PACKAGES)) {
    blockedPermissions.push(INSTALL_PACKAGES);
  }

  return {
    ...root,
    version,
    android: {
      ...root.android,
      versionCode,
      permissions,
      blockedPermissions,
    },
    extra: {
      ...(root.extra ?? {}),
      appEnv: process.env.EXPO_PUBLIC_APP_ENV || 'production',
      backendMode,
      distribution,
    },
  };
};
