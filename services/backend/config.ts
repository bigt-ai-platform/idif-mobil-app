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
 *
 * Production safety: in a live, non-dev build every service URL is mandatory
 * and must be HTTPS. There is deliberately no loopback fallback there — a
 * missing variable fails loudly instead of silently sending user traffic to
 * the device itself.
 */
import { Platform } from 'react-native';
import { isBackendLive } from '@/constants/config';

/** True when the app talks to the dai backend instead of the mock services. */
export { isBackendLive };

const IS_PRODUCTION = !__DEV__;
/**
 * The Playwright live suite runs a production export against loopback HTTP
 * services. Release builds reject EXPO_PUBLIC_E2E=1, so this cannot weaken a
 * shipped app; it only lets the local full-stack run.
 */
const E2E_LOCAL_STACK = process.env.EXPO_PUBLIC_E2E === '1';

function localHost(port: number): string {
  // Android emulators reach the host machine through 10.0.2.2.
  const host = Platform.OS === 'android' ? '10.0.2.2' : '127.0.0.1';
  return `http://${host}:${port}`;
}

function serviceUrl(name: string, value: string | undefined, port: number): string {
  const base = (value ?? '').trim();
  if (base) {
    if (IS_PRODUCTION && isBackendLive && !E2E_LOCAL_STACK && !base.startsWith('https://')) {
      throw new Error(`${name} must use HTTPS in a production build (got '${base}').`);
    }
    return base.replace(/\/+$/, '');
  }
  if (IS_PRODUCTION && isBackendLive && !E2E_LOCAL_STACK) {
    throw new Error(
      `Missing ${name}. Production live builds must set every backend URL ` +
        `(see RELEASE.md); refusing to fall back to a loopback address.`,
    );
  }
  return localHost(port);
}

export const backendUrls = {
  /** Getters keep the check lazy: only the service actually used can fail. */
  get auth() {
    return serviceUrl('EXPO_PUBLIC_AUTH_URL', process.env.EXPO_PUBLIC_AUTH_URL, 8101);
  },
  get gateway() {
    return serviceUrl('EXPO_PUBLIC_GATEWAY_URL', process.env.EXPO_PUBLIC_GATEWAY_URL, 8102);
  },
  get indexer() {
    return serviceUrl('EXPO_PUBLIC_INDEXER_URL', process.env.EXPO_PUBLIC_INDEXER_URL, 8103);
  },
  get feed() {
    return serviceUrl('EXPO_PUBLIC_FEED_URL', process.env.EXPO_PUBLIC_FEED_URL, 8104);
  },
  get kyc() {
    return serviceUrl('EXPO_PUBLIC_KYC_URL', process.env.EXPO_PUBLIC_KYC_URL, 8110);
  },
  get dai() {
    return serviceUrl('EXPO_PUBLIC_DAI_URL', process.env.EXPO_PUBLIC_DAI_URL, 8106);
  },
  /** IDIF-owned backend: IP/projects/campaigns/billing/KYC projections. */
  get idif() {
    return serviceUrl('EXPO_PUBLIC_IDIF_URL', process.env.EXPO_PUBLIC_IDIF_URL, 8110);
  },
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
