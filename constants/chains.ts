/**
 * Bigt-Ai chain endpoints and the default payment rail.
 *
 * Mirrors `../wallet/expo-app/sources/constants/app.ts` so IDIF hands wallet
 * payments to the same L1 order-match chain (`ordermatch`) the wallet uses by
 * default, instead of falling back to L0/settlement (which charges 0.001 BIG
 * per spend). L1 order-chain transfers are fee-free.
 *
 * The private relay at 92.5.34.128 serves a Caddy local-CA certificate that
 * Android does not trust, so production builds must set
 * `EXPO_PUBLIC_L1_ORDER_URL` to a publicly trusted HTTPS host (enforced by
 * `scripts/release-check.ts`). The raw IP remains the local-dev default.
 */
import { isBackendLive } from './config';

const PRIVATE_API_BASE = 'https://92.5.34.128';

/** L0 main chain (BIG settlement, 0.001 BIG fee per spend). */
export const L0_MAINNET_URL = `${PRIVATE_API_BASE}/l0/`;
/** Public L0 node used only for read-only balance checks. */
export const L0_PUBLIC_MAINNET_URL = 'https://eu1.bigtangle.org';
export const L0_TESTNET_URL = 'https://testm.bigt-ai.org';
/** L1 order-match chain, native mainnet (private relay, same as the wallet). */
export const L1_ORDER_MAINNET_URL = `${PRIVATE_API_BASE}/l1/`;
/** L1 order-match chain, testnet (no web proxy — testnet is dev-only). */
export const L1_ORDER_TESTNET_URL = 'https://testm.bigt-ai.org';

/** On-chain id of the L1 order-match chain. */
export const L1_ORDER_CHAIN_ID = 'ordermatch';
/** Wallet payment-screen id for L0 settlement. */
export const L0_CHAIN_ID = '0';

/** Default destination for every IDIF payment handoff. */
export const DEFAULT_PAYMENT_CHAIN_ID = L1_ORDER_CHAIN_ID;
/** Base token id (`bc` = BIG) on L0/L1. */
export const DEFAULT_PAYMENT_TOKEN_ID = 'bc';
export const DEFAULT_PAYMENT_TOKEN_SYMBOL = 'BIG';

/** Network selected at build time, matching `services/walletFileService.ts`. */
export function isTestnetWallet(): boolean {
  return process.env.EXPO_PUBLIC_WALLET_NETWORK === 'test';
}

export interface L1OrderUrlOptions {
  override?: string;
  testnet: boolean;
  /** True for a live, non-dev build: the self-signed IP relay is refused. */
  production: boolean;
}

/** Pure resolver so the production guard is unit-testable. */
export function resolveL1OrderUrl({ override, testnet, production }: L1OrderUrlOptions): string {
  const configured = (override ?? '').trim();
  if (configured) return configured.replace(/\/+$/, '');
  if (testnet) return L1_ORDER_TESTNET_URL;
  if (production) {
    throw new Error(
      'Missing EXPO_PUBLIC_L1_ORDER_URL. Production builds must use a publicly ' +
        'trusted HTTPS host for the L1 order-match chain; the built-in private ' +
        'relay uses a self-signed certificate.',
    );
  }
  return L1_ORDER_MAINNET_URL;
}

/**
 * L0 base URL for read-only balance checks.
 *
 * Writes stay on the private relay used by the companion wallet; reads can use
 * the public mainnet node, which avoids the relay's self-signed certificate on
 * Android. `EXPO_PUBLIC_L0_URL` overrides it.
 */
export function defaultL0Url(): string {
  const configured = (process.env.EXPO_PUBLIC_L0_URL ?? '').trim();
  if (configured) return configured.replace(/\/+$/, '');
  return (isTestnetWallet() ? L0_TESTNET_URL : L0_PUBLIC_MAINNET_URL).replace(/\/+$/, '');
}

/** L1 order-match base URL for the build's network. */
export function defaultL1OrderUrl(): string {
  return resolveL1OrderUrl({
    override: process.env.EXPO_PUBLIC_L1_ORDER_URL,
    testnet: isTestnetWallet(),
    production: !__DEV__ && isBackendLive,
  });
}

/** Safe variant for read-only settings UI; never throws. */
export function displayL1OrderUrl(): string {
  try {
    return defaultL1OrderUrl();
  } catch {
    return 'not configured';
  }
}
