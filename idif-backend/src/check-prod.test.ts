import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./check-prod.ts', import.meta.url));

/** Minimum environment that satisfies the non-feature production checks. */
const baseEnv: NodeJS.ProcessEnv = {
  AUTH_SECRET: 'a'.repeat(64),
  IDIF_CONFIRM_TOKEN: 'b'.repeat(64),
  IDIF_CONFIRM_SERVICE: '1',
  IDIF_CONFIRM_REQUIRE_CHAIN: '1',
  IDIF_CHAIN_ANCHOR: '1',
  BIGT_AI_L1_URL: 'https://l1-social.bigt.ai',
  IDIF_CHAIN_PARAMS: 'main',
  IDIF_ANCHOR_KEY_HEX: 'cc'.repeat(32),
  PUBLIC_BASE_URL: 'https://idif.bigt.ai/api',
  KYC_ISSUER: 'did:web:idif.bigt.ai',
};

function runCheck(extra: NodeJS.ProcessEnv) {
  return spawnSync(
    process.execPath,
    ['--experimental-strip-types', script],
    { env: { ...baseEnv, ...extra }, encoding: 'utf8' },
  );
}

test('explicit opt-outs allow a release with KYC and settlement disabled', () => {
  const result = runCheck({
    IDIF_SETTLEMENT_DISABLED: '1',
    IDIF_KYC_DISABLED: '1',
  });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /production check passed/);
});

test('missing verifier and KYC provider still fail without the opt-outs', () => {
  const result = runCheck({});
  assert.equal(result.status, 1);
  assert.match(result.stderr, /IDIF_PAYMENT_VERIFIER_URL/);
  assert.match(result.stderr, /KYC_PROVIDER_URL/);
});
