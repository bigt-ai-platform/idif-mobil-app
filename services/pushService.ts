/**
 * Push notification registration scaffolding.
 *
 * Token acquisition/delivery is native-only (expo-notifications + FCM/APNs).
 * A native build calls `registerPushToken` with the device token; the IDIF
 * backend stores it per DID. Web builds can call it with a test token but do
 * not receive push messages.
 */
import { Platform } from 'react-native';
import { backendUrls } from './backend/config';
import { ensureIdentity } from './backend/identity';
import { request } from './backend/http';
import { sha256Hex, signDigestHex, utf8 } from './backend/did';

export type PushPlatform = 'android' | 'ios' | 'web' | 'unknown';

export async function registerPushToken(
  token: string,
  platform: PushPlatform = (Platform.OS as PushPlatform) ?? 'unknown',
): Promise<{ ok: boolean; devices: number }> {
  const { did, seed } = await ensureIdentity();
  const ts = Date.now();
  const message = `idif-push:${did}:${token}:${platform}:${ts}`;
  const sig = signDigestHex(seed, sha256Hex(utf8(message)));
  return request<{ ok: boolean; devices: number }>('idif', '/push/register', {
    method: 'POST',
    body: { did, token, platform, ts, sig },
  });
}

/** Endpoint used by native integrations that already hold a device token. */
export const pushRegistrationUrl = `${backendUrls.idif}/push/register`;
