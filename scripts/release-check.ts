// @ts-nocheck
/**
 * scripts/release-check.ts
 * Verifies Android release readiness for Google Play Store submission.
 * Validates build flags, permissions, SDK versions, legal URLs, and i18n keys.
 */
import fs from 'fs';
import path from 'path';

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

// 1. Config Flags Audit
//
// `USE_MOCK_API` is derived from EXPO_PUBLIC_BACKEND_MODE at build time, so the
// audit must evaluate the same input instead of grepping for the literal
// `= true`. Running `npm run check:release` without a live mode now fails.
const configFile = fs.readFileSync(path.join(ROOT, 'constants', 'config.ts'), 'utf8');
const backendMode = (process.env.EXPO_PUBLIC_BACKEND_MODE ?? 'mock').toLowerCase();
const LIVE_MODES = ['live', 'backend', 'real'];
const isLiveMode = LIVE_MODES.includes(backendMode);
const isMock = !isLiveMode;
const isDemo = isMock;
const isEscrow = /export const ESCROW_ENABLED\s*=\s*true/.test(configFile);
const planMode = (process.env.EXPO_PUBLIC_PLAN_PURCHASE_MODE ?? 'none').trim();
const e2eEnabled = process.env.EXPO_PUBLIC_E2E === '1';

check(
  'USE_MOCK_API is false',
  !isMock,
  isMock
    ? `EXPO_PUBLIC_BACKEND_MODE is '${backendMode}' (mock active); build with 'live'`
    : 'OK',
);
check(
  'DEMO_MODE is false',
  !isDemo,
  isDemo ? 'DEMO_MODE is active (mock mode)' : 'OK',
);
check('ESCROW_ENABLED is false', !isEscrow, isEscrow ? 'ESCROW_ENABLED is true' : 'OK');
check("PLAN_PURCHASE_MODE is 'none'", planMode === 'none', `PLAN_PURCHASE_MODE is '${planMode}'`);
check('E2E test hooks are disabled', !e2eEnabled, e2eEnabled ? 'EXPO_PUBLIC_E2E=1' : 'OK');

if (isLiveMode) {
  const required = [
    'EXPO_PUBLIC_AUTH_URL',
    'EXPO_PUBLIC_GATEWAY_URL',
    'EXPO_PUBLIC_INDEXER_URL',
    'EXPO_PUBLIC_FEED_URL',
    'EXPO_PUBLIC_IDIF_URL',
    'EXPO_PUBLIC_KYC_URL',
  ];
  const bad = required.filter((name) => {
    const value = (process.env[name] ?? '').trim();
    return (
      !value ||
      !value.startsWith('https://') ||
      /localhost|127\.0\.0\.1|10\.0\.2\.2|example\.com/i.test(value)
    );
  });
  check(
    'Live EXPO_PUBLIC_* URLs are production HTTPS',
    bad.length === 0,
    bad.length === 0 ? 'OK' : `Invalid/unset: ${bad.join(', ')}`,
  );
}

// 2. Legal URLs Audit
const legalUrlsMatch = configFile.match(/export const LEGAL_URLS\s*=\s*({[\s\S]*?})\s*as const/);
if (legalUrlsMatch) {
  const urlsObj = eval(`(${legalUrlsMatch[1]})`);
  const placeholders = Object.entries(urlsObj).filter(([_, url]) =>
    typeof url !== 'string' || !url.startsWith('https://') || url.includes('example.com') || url.includes('localhost')
  );
  check('LEGAL_URLS are valid HTTPS', placeholders.length === 0,
    placeholders.length > 0 ? `Placeholders found: ${placeholders.map(([k, u]) => `${k}=${u}`).join(', ')}` : 'OK'
  );
} else {
  check('LEGAL_URLS defined', false, 'Could not parse LEGAL_URLS from config.ts');
}

// 3. App Manifest & Permissions Audit
const appJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8'));
const android = appJson.expo?.android || {};
const permissions: string[] = android.permissions || [];
const targetSdk = android.targetSdkVersion || 0;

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
check('No forbidden permissions in app.json', foundForbidden.length === 0,
  foundForbidden.length > 0 ? `Forbidden permissions detected: ${foundForbidden.join(', ')}` : 'OK'
);
check('targetSdkVersion is at least 36', targetSdk >= 36, `targetSdkVersion is ${targetSdk}`);
check('allowBackup is false', android.allowBackup === false, `allowBackup is ${android.allowBackup}`);

// 4. i18n Translation Keys Parity
const enJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', 'en.json'), 'utf8'));
const deJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'locales', 'de.json'), 'utf8'));

function getLeaves(obj: Record<string, any>, prefix = ''): string[] {
  let keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys = keys.concat(getLeaves(v, full));
    } else {
      keys.push(full);
    }
  }
  return keys;
}

const enKeys = new Set(getLeaves(enJson));
const deKeys = new Set(getLeaves(deJson));

const missingInDe = [...enKeys].filter((k) => !deKeys.has(k));
const missingInEn = [...deKeys].filter((k) => !enKeys.has(k));

check('i18n parity between en.json and de.json',
  missingInDe.length === 0 && missingInEn.length === 0,
  missingInDe.length > 0 ? `${missingInDe.length} missing in de.json (e.g. ${missingInDe.slice(0, 3).join(', ')})` :
  missingInEn.length > 0 ? `${missingInEn.length} missing in en.json` : 'OK'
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
  console.log('\x1b[32mAudit PASSED. Ready for Google Play production build.\x1b[0m\n');
  process.exit(0);
}
