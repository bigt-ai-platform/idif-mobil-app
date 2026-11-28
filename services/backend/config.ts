/**
 * Backend integration configuration.
 *
 * The IDIF backend lives in `../dai` and exposes four services:
 *   auth :8101 · content-gateway :8102 · graph-indexer :8103 · feed-api :8104
 *   kyc  :8107 (optional)
 *
 * `EXPO_PUBLIC_BACKEND_MODE=live` switches the app from the local mock/ledger
 * simulator to the real services. Every URL can be overridden individually.
 * On an Android emulator the host loopback is `10.0.2.2`; on a physical device
 * point these at the machine running `./scripts/dev.sh` in `../dai`.
 */
import { Platform } from 'react-native';

const MODE = (process.env.EXPO_PUBLIC_BACKEND_MODE ?? 'mock').toLowerCase();

/** True when the app talks to the dai backend instead of the mock services. */
export const isBackendLive = MODE === 'live' || MODE === 'backend' || MODE === 'real';

function localHost(port: number): string {
  // Android emulators reach the host machine through 10.0.2.2.
  const host = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1';
  return `http://${host}:${port}`;
}

function url(value: string | undefined, port: number): string {
  const base = (value ?? '').trim() || localHost(port);
  return base.replace(/\/+$/, '');
}

export const backendUrls = {
  auth: url(process.env.EXPO_PUBLIC_AUTH_URL, 8101),
  gateway: url(process.env.EXPO_PUBLIC_GATEWAY_URL, 8102),
  indexer: url(process.env.EXPO_PUBLIC_INDEXER_URL, 8103),
  feed: url(process.env.EXPO_PUBLIC_FEED_URL, 8104),
  kyc: url(process.env.EXPO_PUBLIC_KYC_URL, 8110),
  dai: url(process.env.EXPO_PUBLIC_DAI_URL, 8106),
  /** IDIF-owned backend: IP/projects/campaigns/billing/KYC projections. */
  idif: url(process.env.EXPO_PUBLIC_IDIF_URL, 8110),
} as const;

export type BackendRole = keyof typeof backendUrls;

/** Request timeout for ordinary API calls. */
export const BACKEND_TIMEOUT_MS = 15_000;

/** SecureStore keys owned by the backend layer. */
export const SECURE_KEYS = {
  identitySeed: 'idif-identity-seed',
  sessionToken: 'idif_session_token',
  profile: 'idif-identity-profile',
} as const;
