/**
 * Bigt-Ai chain endpoints and the default payment rail.
 *
 * Mirrors `../wallet/expo-app/sources/constants/app.ts` so IDIF hands wallet
 * payments to the same L1 order-match chain (`ordermatch`) the wallet uses by
 * default, instead of falling back to L0/settlement (which charges 0.001 BIG
 * per spend). L1 order-chain transfers are fee-free.
 */
const PRIVATE_API_BASE = "https://92.5.34.128";

/** L0 main chain (BIG settlement, 0.001 BIG fee per spend). */
export const L0_MAINNET_URL = `${PRIVATE_API_BASE}/l0/`;
/** L1 order-match chain, native mainnet (private relay, same as the wallet). */
export const L1_ORDER_MAINNET_URL = `${PRIVATE_API_BASE}/l1/`;
/** L1 order-match chain, testnet (no web proxy — testnet is dev-only). */
export const L1_ORDER_TESTNET_URL = "https://testm.bigt-ai.org";

/** On-chain id of the L1 order-match chain. */
export const L1_ORDER_CHAIN_ID = "ordermatch";
/** Wallet payment-screen id for L0 settlement. */
export const L0_CHAIN_ID = "0";

/** Default destination for every IDIF payment handoff. */
export const DEFAULT_PAYMENT_CHAIN_ID = L1_ORDER_CHAIN_ID;
/** Base token id (`bc` = BIG) on L0/L1. */
export const DEFAULT_PAYMENT_TOKEN_ID = "bc";
export const DEFAULT_PAYMENT_TOKEN_SYMBOL = "BIG";

/** Network selected at build time, matching `services/walletFileService.ts`. */
export function isTestnetWallet(): boolean {
  return process.env.EXPO_PUBLIC_WALLET_NETWORK === "test";
}

/** L1 order-match base URL for the build's network. */
export function defaultL1OrderUrl(): string {
  const override = (process.env.EXPO_PUBLIC_L1_ORDER_URL ?? "").trim();
  if (override) return override.replace(/\/+$/, "");
  return isTestnetWallet() ? L1_ORDER_TESTNET_URL : L1_ORDER_MAINNET_URL;
}
