/**
 * Regenerate public/.well-known/assetlinks.json.
 *
 * Always includes the certificate pinned in signing.sha256. Play App Signing
 * re-signs AAB uploads with Google's key, so a Play build also needs that
 * certificate's SHA-256. Provide one or more comma-separated fingerprints in
 * PLAY_APP_SIGNING_SHA256 (Play Console → App integrity → App signing key
 * certificate). Without it, App Links only verify for the local release key.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PINNED = readFileSync(path.join(ROOT, 'signing.sha256'), 'utf8').trim();
const TARGET = path.join(ROOT, 'public', '.well-known', 'assetlinks.json');

function normalize(value) {
  const hex = value.replace(/[^0-9a-fA-F]/g, '').toUpperCase();
  if (!/^[0-9A-F]{64}$/.test(hex)) {
    throw new Error(`assetlinks: invalid SHA-256 fingerprint: ${value}`);
  }
  return hex.match(/.{2}/g).join(':');
}

const extra = (process.env.PLAY_APP_SIGNING_SHA256 ?? '')
  .split(/[,\s]+/)
  .map((value) => value.trim())
  .filter(Boolean);
const fingerprints = [...new Set([normalize(PINNED), ...extra.map(normalize)])];

if (
  (process.env.EXPO_PUBLIC_DISTRIBUTION ?? '').trim().toLowerCase() === 'play' &&
  extra.length === 0
) {
  console.warn(
    'assetlinks: PLAY_APP_SIGNING_SHA256 is unset; Play App Signing builds will not verify idif.app links.',
  );
}

const document = [
  {
    relation: ['delegate_permission/common.handle_all_urls'],
    target: {
      namespace: 'android_app',
      package_name: 'com.idif.app',
      sha256_cert_fingerprints: fingerprints,
    },
  },
];

writeFileSync(TARGET, `${JSON.stringify(document, null, 2)}\n`);
console.log(`assetlinks: ${fingerprints.length} certificate fingerprint(s) in ${path.relative(ROOT, TARGET)}`);
