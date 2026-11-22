/**
 * Device identity + backend session storage.
 *
 * The private key never leaves the device: a 32-byte Ed25519 seed lives in
 * SecureStore (Keystore/Keychain-backed) and the DID is derived from it. The
 * dai auth service has no passwords — login is a challenge signed by this key
 * (see `login()` in ./api).
 */
import { Platform } from 'react-native';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SECURE_KEYS } from './config';
import {
  bytesToHex,
  didFromSeed,
  hexToBytes,
  isValidDidKey,
  signChallengeHex,
  signDigestHex,
} from './did';

export interface IdentityProfile {
  handle: string;
  name: string;
  email?: string;
  role?: string;
  avatarUrl?: string;
  bio?: string;
}

export interface DeviceIdentity {
  did: string;
  seed: Uint8Array;
  profile: IdentityProfile;
}

const web = Platform.OS === 'web';

async function readSecure(key: string): Promise<string | null> {
  if (web) return AsyncStorage.getItem(key);
  return SecureStore.getItemAsync(key);
}

async function writeSecure(key: string, value: string): Promise<void> {
  if (web) {
    await AsyncStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value);
}

async function deleteSecure(key: string): Promise<void> {
  if (web) {
    await AsyncStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

let cached: DeviceIdentity | null = null;

/** Read the stored identity, verifying that the seed still matches the DID. */
export async function getIdentity(): Promise<DeviceIdentity | null> {
  if (cached) return cached;
  const [seedHex, profileJson] = await Promise.all([
    readSecure(SECURE_KEYS.identitySeed),
    readSecure(SECURE_KEYS.profile),
  ]);
  if (!seedHex) return null;
  let seed: Uint8Array;
  try {
    seed = hexToBytes(seedHex);
  } catch {
    return null;
  }
  if (seed.length !== 32) return null;
  const did = didFromSeed(seed);
  if (!isValidDidKey(did)) return null;
  const profile = parseProfile(profileJson, did);
  cached = { did, seed, profile };
  return cached;
}

/** Create a fresh Ed25519 identity (the account IS this key). */
export async function createIdentity(profile?: Partial<IdentityProfile>): Promise<DeviceIdentity> {
  const seed = Crypto.getRandomBytes(32);
  const did = didFromSeed(seed);
  const resolved: IdentityProfile = {
    handle: profile?.handle?.trim() || 'idif',
    name: profile?.name?.trim() || 'IDIF User',
    email: profile?.email,
    role: profile?.role,
    avatarUrl: profile?.avatarUrl,
    bio: profile?.bio,
  };
  await writeSecure(SECURE_KEYS.identitySeed, bytesToHex(seed));
  await writeSecure(SECURE_KEYS.profile, JSON.stringify(resolved));
  cached = { did, seed, profile: resolved };
  return cached;
}

/** Return the existing identity, or create one when the device has none. */
export async function ensureIdentity(profile?: Partial<IdentityProfile>): Promise<DeviceIdentity> {
  return (await getIdentity()) ?? createIdentity(profile);
}

/** Persist profile fields (display name, role, ...) without touching the key. */
export async function updateIdentityProfile(patch: Partial<IdentityProfile>): Promise<DeviceIdentity | null> {
  const identity = await getIdentity();
  if (!identity) return null;
  const profile = { ...identity.profile, ...patch };
  await writeSecure(SECURE_KEYS.profile, JSON.stringify(profile));
  cached = { ...identity, profile };
  return cached;
}

/** Remove the device key (used by account deletion / reset). */
export async function forgetIdentity(): Promise<void> {
  cached = null;
  await Promise.all([
    deleteSecure(SECURE_KEYS.identitySeed),
    deleteSecure(SECURE_KEYS.profile),
    deleteSecure(SECURE_KEYS.sessionToken),
  ]);
}

export async function signLoginChallenge(nonceHex: string): Promise<{ did: string; signature: string }> {
  const identity = await ensureIdentity();
  return {
    did: identity.did,
    signature: signChallengeHex(identity.seed, nonceHex),
  };
}

export async function signRecordDigest(digestHex: string): Promise<{ did: string; signature: string }> {
  const identity = await ensureIdentity();
  return {
    did: identity.did,
    signature: signDigestHex(identity.seed, digestHex),
  };
}

// ── session token ────────────────────────────────────────────────────────

export async function getSessionToken(): Promise<string | null> {
  return readSecure(SECURE_KEYS.sessionToken);
}

export async function setSessionToken(token: string | null): Promise<void> {
  if (!token) {
    await deleteSecure(SECURE_KEYS.sessionToken);
    return;
  }
  await writeSecure(SECURE_KEYS.sessionToken, token);
}

/**
 * DID embedded in a session token. Token format is `base64url(JSON{did,iat})
 * .HMAC` (two parts, payload before the LAST dot). The client only reads
 * `did` so it never presents a token minted for another wallet.
 */
export function sessionDid(token: string): string | null {
  try {
    const idx = token.lastIndexOf('.');
    if (idx <= 0) return null;
    const b64 = token.slice(0, idx).replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(globalThis.atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, '='))) as {
      did?: unknown;
    };
    return typeof json.did === 'string' ? json.did : null;
  } catch {
    return null;
  }
}

function parseProfile(json: string | null, did: string): IdentityProfile {
  if (json) {
    try {
      const parsed = JSON.parse(json) as Partial<IdentityProfile>;
      if (parsed && typeof parsed === 'object') {
        return {
          handle: typeof parsed.handle === 'string' ? parsed.handle : 'idif',
          name: typeof parsed.name === 'string' ? parsed.name : 'IDIF User',
          email: parsed.email,
          role: parsed.role,
          avatarUrl: parsed.avatarUrl,
          bio: parsed.bio,
        };
      }
    } catch {
      /* fall through */
    }
  }
  return { handle: `idif-${did.slice(-6)}`, name: 'IDIF User' };
}
