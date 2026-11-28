// @ts-nocheck
/**
 * scripts/release-check.ts
 * Verifies Android release readiness for Google Play Store submission.
 * Validates build flags, service URLs, distribution permissions, SDK versions,
 * legal URLs, developer-tool gating and i18n keys in every shipped language.
 */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

interface CheckResult {
  name: string;
  passed: boolean;
  message: string;
}

const results: CheckResult[] = [];
const ROOT = process.cwd();

function check(name: string, passed: boolean, message: string) {
  results.push({ name, passed, message });
}

function read(relative: string): string {
  return fs.readFileSync(path.join(ROOT, relative), 'utf8');
}

/** A URL is production-safe when it is HTTPS and not a loopback/placeholder. */
function isProductionUrl(value: string | undefined): boolean {
  const url = (value ?? '').trim();
  return (
    url.startsWith('https://') &&
    !/localhost|127\.0\.0\.1|10\.0\.2\.2|0\.0\.0\.0|example\.(com|org|net)/i.test(url)
  );
}

function leaves(obj: Record<string, any>, prefix = ''): string[] {
  let keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys = keys.concat(leaves(v, full));
    } else {
      keys.push(full);
    }
  }
  return keys;
}

// 1. Config Flags Audit
//
// `USE_MOCK_API` is derived from EXPO_PUBLIC_BACKEND_MODE at build time, so the
// audit must evaluate the same input instead of grepping for the literal
// `= true`. Only the exact value `live` is accepted: `backend` and `real` used
// to pass this audit while the app still ran the mock stores.
const configFile = read(path.join('constants', 'config.ts'));
const backendMode = (process.env.EXPO_PUBLIC_BACKEND_MODE ?? 'mock').trim().toLowerCase();
const isLiveMode = backendMode === 'live';
const isMock = !isLiveMode;
const isDemo = isMock;
const isEscrow = /export const ESCROW_ENABLED\s*=\s*true/.test(configFile);
const planMode = (process.env.EXPO_PUBLIC_PLAN_PURCHASE_MODE ?? 'none').trim();
const e2eEnabled = process.env.EXPO_PUBLIC_E2E === '1';

check(
  "EXPO_PUBLIC_BACKEND_MODE is 'live'",
  isLiveMode,
  isLiveMode ? 'OK' : `EXPO_PUBLIC_BACKEND_MODE is '${backendMode}'; build with 'live'`,
);
check('USE_MOCK_API is false', !isMock, isMock ? 'mock mode is active' : 'OK');
check('DEMO_MODE is false', !isDemo, isDemo ? 'DEMO_MODE is active (mock mode)' : 'OK');
check('ESCROW_ENABLED is false', !isEscrow, isEscrow ? 'ESCROW_ENABLED is true' : 'OK');
check("PLAN_PURCHASE_MODE is 'none'", planMode === 'none', `PLAN_PURCHASE_MODE is '${planMode}'`);
check('E2E test hooks are disabled', !e2eEnabled, e2eEnabled ? 'EXPO_PUBLIC_E2E=1' : 'OK');

// 2. Backend service URLs
// Missing or local URLs must fail the audit: a production app must never fall
// back to 10.0.2.2 / 127.0.0.1 (see services/backend/config.ts).
if (isLiveMode) {
  const required = [
    'EXPO_PUBLIC_AUTH_URL',
    'EXPO_PUBLIC_GATEWAY_URL',
    'EXPO_PUBLIC_INDEXER_URL',
    'EXPO_PUBLIC_FEED_URL',
    'EXPO_PUBLIC_IDIF_URL',
    'EXPO_PUBLIC_KYC_URL',
    'EXPO_PUBLIC_DAI_URL',
    'EXPO_PUBLIC_L1_ORDER_URL',
    // Production crashes must reach the team; an unset collector would make
    // every release build silently unobservable.
    'EXPO_PUBLIC_CRASH_REPORT_URL',
  ];
  const bad = required.filter((name) => !isProductionUrl(process.env[name]));
  check(
    'Live backend URLs are production HTTPS',
    bad.length === 0,
    bad.length === 0 ? 'OK' : `Missing/invalid: ${bad.join(', ')}`,
  );

  // The old private relay was a raw IP with a self-signed certificate. Require
  // a name so a publicly trusted certificate (and cert rotation) is possible.
  const l1 = (process.env.EXPO_PUBLIC_L1_ORDER_URL ?? '').trim();
  const l1RawIp = /^https:\/\/\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?(?:\/|$)/i.test(l1);
  check(
    'L1 order chain uses a trusted hostname',
    !l1RawIp,
    l1RawIp ? `EXPO_PUBLIC_L1_ORDER_URL is a raw IP (${l1})` : 'OK',
  );
}

// Optional endpoints are allowed to be unset, but must be safe when present.
const optionalUrls = ['EXPO_PUBLIC_CONFIG_URL', 'EXPO_PUBLIC_OTA_BASE'];
const badOptional = optionalUrls.filter((name) => {
  const value = (process.env[name] ?? '').trim();
  return value.length > 0 && !isProductionUrl(value);
});
check(
  'Optional URLs are production HTTPS',
  badOptional.length === 0,
  badOptional.length === 0 ? 'OK' : `Invalid: ${badOptional.join(', ')}`,
);

// 3. Legal URLs Audit
const legalUrlsMatch = configFile.match(/export const LEGAL_URLS\s*=\s*({[\s\S]*?})\s*as const/);
if (legalUrlsMatch) {
  const urlsObj = eval(`(${legalUrlsMatch[1]})`);
  const placeholders = Object.entries(urlsObj).filter(
    ([_, url]) =>
      typeof url !== 'string' ||
      !url.startsWith('https://') ||
      url.includes('example.com') ||
      url.includes('localhost'),
  );
  check(
    'LEGAL_URLS are valid HTTPS',
    placeholders.length === 0,
    placeholders.length > 0
      ? `Placeholders found: ${placeholders.map(([k, u]) => `${k}=${u}`).join(', ')}`
      : 'OK',
  );
} else {
  check('LEGAL_URLS defined', false, 'Could not parse LEGAL_URLS from config.ts');
}

// 4. Resolved manifest & permissions Audit
// Resolve app.config.js exactly like a build so the Play/APK distribution
// switch (REQUEST_INSTALL_PACKAGES) is evaluated, not just app.json.
const appJson = JSON.parse(read('app.json'));
const distribution =
  (process.env.EXPO_PUBLIC_DISTRIBUTION ?? 'play').trim().toLowerCase() === 'apk'
    ? 'apk'
    : 'play';

let resolvedAndroid = { ...(appJson.expo?.android ?? {}) };
try {
  const resolveConfig = require(path.join(ROOT, 'app.config.js'));
  const resolved = resolveConfig({ config: appJson.expo });
  resolvedAndroid = resolved.android ?? resolvedAndroid;
} catch (error) {
  check(
    'app.config.js resolves for this build',
    false,
    error instanceof Error ? error.message : String(error),
  );
}

const permissions: string[] = resolvedAndroid.permissions || [];
// SDK 57 configures SDK levels through expo-build-properties, not app.json.
const buildProperties = (appJson.expo?.plugins || []).find(
  (plugin) => Array.isArray(plugin) && plugin[0] === 'expo-build-properties',
);
const targetSdk =
  buildProperties?.[1]?.android?.targetSdkVersion ??
  resolvedAndroid.targetSdkVersion ??
  0;

const FORBIDDEN_PERMISSIONS = [
  'android.permission.CAMERA',
  'android.permission.RECORD_AUDIO',
  'android.permission.ACCESS_FINE_LOCATION',
  'android.permission.ACCESS_COARSE_LOCATION',
  'android.permission.READ_EXTERNAL_STORAGE',
  'android.permission.WRITE_EXTERNAL_STORAGE',
  'android.permission.READ_MEDIA_IMAGES',
  'android.permission.READ_MEDIA_VIDEO',
  'android.permission.READ_MEDIA_AUDIO',
  'android.permission.READ_PHONE_STATE',
  'android.permission.ACCESS_BACKGROUND_LOCATION',
  'android.permission.SYSTEM_ALERT_WINDOW',
  'com.google.android.gms.permission.AD_ID',
];

const foundForbidden = permissions.filter((p) => FORBIDDEN_PERMISSIONS.includes(p));
check(
  'No forbidden permissions in app.json',
  foundForbidden.length === 0,
  foundForbidden.length > 0
    ? `Forbidden permissions detected: ${foundForbidden.join(', ')}`
    : 'OK',
);
check('targetSdkVersion is at least 36', targetSdk >= 36, `targetSdkVersion is ${targetSdk}`);
check(
  'allowBackup is false',
  resolvedAndroid.allowBackup === false,
  `allowBackup is ${resolvedAndroid.allowBackup}`,
);

const INSTALL_PERMISSION = 'android.permission.REQUEST_INSTALL_PACKAGES';
if (distribution === 'play') {
  const stillDeclared = permissions.includes(INSTALL_PERMISSION);
  const blocked = (resolvedAndroid.blockedPermissions || []).includes(INSTALL_PERMISSION);
  check(
    'Play build cannot install APKs',
    !stillDeclared && blocked,
    stillDeclared
      ? 'REQUEST_INSTALL_PACKAGES is still declared'
      : blocked
        ? 'OK'
        : 'REQUEST_INSTALL_PACKAGES is not blocked',
  );
} else {
  const blocked = (resolvedAndroid.blockedPermissions || []).includes(INSTALL_PERMISSION);
  check(
    'APK build keeps the installer permission',
    permissions.includes(INSTALL_PERMISSION) && !blocked,
    blocked
      ? 'REQUEST_INSTALL_PACKAGES is blocked'
      : permissions.includes(INSTALL_PERMISSION)
        ? 'OK'
        : 'REQUEST_INSTALL_PACKAGES missing',
  );
}

// 5. Developer tools must stay out of production builds
const settingsSource = read(
  path.join('app', '(tabs)', 'profile', 'settings', 'index.tsx'),
);
check(
  'Settings gates the developer section',
  /DEV_TOOLS_ENABLED\s*\?\s*<DevSection/.test(settingsSource),
  /DEV_TOOLS_ENABLED\s*\?\s*<DevSection/.test(settingsSource)
    ? 'OK'
    : 'DevSection is rendered unconditionally',
);

const devRoutes = [
  path.join('app', 'dev', 'state-gallery.tsx'),
  path.join('app', 'ui-kit.tsx'),
  path.join('app', 'safety', 'moderation-dev.tsx'),
  path.join('app', 'settings.tsx'),
];
const ungatedRoutes = devRoutes.filter((route) => !/<DevOnly>/.test(read(route)));
check(
  'Developer routes redirect in production',
  ungatedRoutes.length === 0,
  ungatedRoutes.length === 0 ? 'OK' : `Missing <DevOnly>: ${ungatedRoutes.join(', ')}`,
);

// 6. i18n Translation Keys Parity (all shipped languages)
const APP_LOCALES = ['en', 'zh', 'de', 'ja', 'fr', 'es', 'hi', 'ar', 'pt', 'id', 'ru', 'ko'];
const enKeys = new Set(leaves(JSON.parse(read(path.join('locales', 'en.json')))));
const localeProblems: string[] = [];
for (const locale of APP_LOCALES) {
  if (locale === 'en') continue;
  const file = path.join('locales', `${locale}.json`);
  if (!fs.existsSync(path.join(ROOT, file))) {
    localeProblems.push(`${locale}: missing file`);
    continue;
  }
  const keys = new Set(leaves(JSON.parse(read(file))));
  const missing = [...enKeys].filter((k) => !keys.has(k));
  const extra = [...keys].filter((k) => !enKeys.has(k));
  if (missing.length > 0) localeProblems.push(`${locale}: ${missing.length} missing`);
  if (extra.length > 0) localeProblems.push(`${locale}: ${extra.length} extra`);
}
check(
  'i18n parity across all 12 languages',
  localeProblems.length === 0,
  localeProblems.length === 0 ? 'OK' : localeProblems.join('; '),
);

// Summary Output
console.log('\n========================================');
console.log('   IDIF GOOGLE PLAY RELEASE AUDIT');
console.log('========================================\n');

let hasFailure = false;
for (const r of results) {
  const mark = r.passed ? '\x1b[32m[PASS]\x1b[0m' : '\x1b[31m[FAIL]\x1b[0m';
  console.log(`${mark} ${r.name.padEnd(42)} : ${r.message}`);
  if (!r.passed) hasFailure = true;
}

console.log('\n========================================');
if (hasFailure) {
  console.error('\x1b[31mAudit FAILED. Fix highlighted issues before production release build.\x1b[0m\n');
  process.exit(1);
} else {
  console.log(`\x1b[32mAudit PASSED (${distribution} distribution). Ready for production build.\x1b[0m\n`);
  process.exit(0);
}
