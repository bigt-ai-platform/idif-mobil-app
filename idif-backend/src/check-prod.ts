/**
 * Production readiness check for idif-backend.
 *
 * Run with the production environment: `npm --prefix idif-backend run check:prod`.
 * Dev flags are intentionally rejected; a real relay, payment verifier and KYC
 * provider must be configured before this passes.
 *
 * Two features can be switched off explicitly:
 * - `IDIF_SETTLEMENT_DISABLED=1` — no automatic pledge/payout settlement; the
 *   trusted operator endpoints remain the only settlement path.
 * - `IDIF_KYC_DISABLED=1` — identity verification is served as unavailable.
 * A missing value still fails: opting out must be deliberate.
 */
const problems: string[] = [];
const placeholderUrl = (value: string | undefined): boolean =>
  !value || /example\.(com|net|org)|localhost|127\.0\.0\.1/i.test(value);
const settlementDisabled = process.env.IDIF_SETTLEMENT_DISABLED === '1';
const kycDisabled = process.env.IDIF_KYC_DISABLED === '1';

if (process.env.IDIF_AUTO_CONFIRM === '1') problems.push('IDIF_AUTO_CONFIRM must be unset');
if (process.env.KYC_DEV_COMPLETE === '1') problems.push('KYC_DEV_COMPLETE must be unset');
if (process.env.BILLING_DEV_VERIFY === '1') problems.push('BILLING_DEV_VERIFY must be unset');
if (!process.env.AUTH_SECRET || process.env.AUTH_SECRET === 'dev-secret') {
  problems.push('AUTH_SECRET must be a production secret');
}
if (!process.env.IDIF_CONFIRM_TOKEN || process.env.IDIF_CONFIRM_TOKEN === 'local-dev-idif-confirm') {
  problems.push('IDIF_CONFIRM_TOKEN must be a production secret');
}
if (process.env.IDIF_CONFIRM_SERVICE !== '1') {
  problems.push('IDIF_CONFIRM_SERVICE=1 is required (auto-confirm is not allowed)');
}
if (process.env.IDIF_CONFIRM_REQUIRE_CHAIN !== '1') {
  problems.push('IDIF_CONFIRM_REQUIRE_CHAIN=1 is required (visibility must wait for L1 finality)');
}
if (!settlementDisabled && placeholderUrl(process.env.IDIF_PAYMENT_VERIFIER_URL)) {
  problems.push(
    'IDIF_PAYMENT_VERIFIER_URL must point at the trusted payment verifier (or set IDIF_SETTLEMENT_DISABLED=1)',
  );
}
if (process.env.IDIF_CHAIN_ANCHOR !== '1') problems.push('IDIF_CHAIN_ANCHOR=1 is required');
if (!process.env.BIGT_AI_L1_URL) problems.push('BIGT_AI_L1_URL must point at L1-SOCIAL');
if (process.env.IDIF_CHAIN_PARAMS !== 'main' && process.env.CHAIN_PARAMS !== 'main') {
  problems.push('IDIF_CHAIN_PARAMS=main is required for the Mainnet SOCIAL deploy');
}
if (!process.env.IDIF_ANCHOR_KEY_HEX && !process.env.ANCHOR_KEY_HEX) {
  problems.push('IDIF_ANCHOR_KEY_HEX must hold a funded chain key');
}
if (process.env.IDIF_EQUITY_MINTING === '1') {
  if (!process.env.IDIF_ORDER_URL) problems.push('IDIF_ORDER_URL must point at L1 order');
  if (!process.env.IDIF_EQUITY_ISSUER_KEY_HEX) {
    problems.push('IDIF_EQUITY_ISSUER_KEY_HEX must hold a funded order-chain issuer key');
  }
  if (process.env.IDIF_ORDER_NETWORK !== 'main') {
    problems.push('IDIF_ORDER_NETWORK=main is required for production order minting');
  }
  if (!process.env.IDIF_ORDER_APPROVAL_TOKEN || process.env.IDIF_ORDER_APPROVAL_TOKEN === 'local-dev-order-approval') {
    problems.push('IDIF_ORDER_APPROVAL_TOKEN must be a production secret');
  }
}
if (!kycDisabled && placeholderUrl(process.env.KYC_PROVIDER_URL)) {
  problems.push('KYC_PROVIDER_URL must point at the provider (or set IDIF_KYC_DISABLED=1)');
}
if (!process.env.PUBLIC_BASE_URL && !process.env.KYC_CALLBACK_URL) {
  problems.push('PUBLIC_BASE_URL (or KYC_CALLBACK_URL) must expose /kyc/callback');
}
if (!kycDisabled && !process.env.KYC_ISSUER) problems.push('KYC_ISSUER must be configured');

if (problems.length) {
  console.error('idif-backend production check failed:');
  for (const problem of problems) console.error(`- ${problem}`);
  process.exit(1);
}
console.log('idif-backend production check passed');
