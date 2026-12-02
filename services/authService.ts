/**
 * Authentication.
 *
 * Live mode (`EXPO_PUBLIC_BACKEND_MODE=live`) authenticates with the device's
 * Ed25519 did:key against the dai auth service (challenge-response). There are
 * no backend passwords: the key in SecureStore is the account. The legacy
 * mock credential path stays available for demo builds.
 */
import { mockDelay } from './mockDelay';
import { currentUser } from '@/data/user';
import type { User, AuthSession } from '@/types';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { isBackendLive } from './backend/config';
import {
  createIdentity,
  ensureIdentity,
  forgetIdentity,
  getIdentity,
  getSessionToken,
  setSessionToken,
  updateIdentityProfile,
  type IdentityProfile,
} from './backend/identity';
import { login } from './backend/http';
import { syncBackendState } from './backend/sync';
import { authenticateDevice } from './deviceAuth';

const SESSION_KEY = 'idif_session_token';

/** SecureStore has no web implementation; the web build uses AsyncStorage. */
const sessionStore =
  Platform.OS === 'web'
    ? {
        set: (value: string) => AsyncStorage.setItem(SESSION_KEY, value),
        delete: () => AsyncStorage.removeItem(SESSION_KEY),
        get: () => AsyncStorage.getItem(SESSION_KEY),
      }
    : {
        set: (value: string) => SecureStore.setItemAsync(SESSION_KEY, value),
        delete: () => SecureStore.deleteItemAsync(SESSION_KEY),
        get: () => SecureStore.getItemAsync(SESSION_KEY),
      };

async function requireDeviceAuth(reason: string): Promise<void> {
  const approved = await authenticateDevice(reason);
  if (!approved) {
    throw new Error(
      'Device authentication is required to use the wallet key on this device.',
    );
  }
}

/** Legacy demo credentials (mock mode only). */
const MOCK_CREDENTIALS = {
  username: 'neelesh',
  password: 'Idif@2026',
};

/** In-memory registry for newly registered users in this session */
const mockUserRegistry: Record<string, { user: User; password: string }> = {};

function sessionFor(userId: string, token: string): AuthSession {
  return {
    userId,
    token,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  };
}

async function userFromIdentity(): Promise<User> {
  const identity = await ensureIdentity();
  const profile = identity.profile;
  return {
    id: identity.did,
    name: profile.name,
    username: profile.handle,
    email: profile.email ?? '',
    avatarUrl: profile.avatarUrl ?? '',
    bio: profile.bio ?? '',
    role: profile.role ?? 'creator',
    tier: 'FREE',
    walletBalance: 0,
    joinedAt: new Date().toISOString(),
    projectCount: 0,
    collaboratorCount: 0,
  };
}

async function liveSession(profilePatch?: Partial<IdentityProfile>): Promise<{ user: User; session: AuthSession }> {
  if (profilePatch) await updateIdentityProfile(profilePatch);
  await ensureIdentity(profilePatch);
  const token = await login();
  const user = await userFromIdentity();
  // Populate the projection cache before the first screen paints.
  await syncBackendState(user.id).catch((error) => console.warn('backend sync failed', error));
  return { user, session: sessionFor(user.id, token) };
}

export const authService = {
  async signIn(
    username: string,
    _password: string
  ): Promise<{ user: User; session: AuthSession }> {
    if (isBackendLive) {
      // The device key is the account; the handle only labels the profile.
      // Starting a session for an existing key requires the device credential.
      if (await getIdentity()) {
        await requireDeviceAuth('Authenticate to sign in with your wallet key');
      }
      return liveSession({
        handle: username.trim().toLowerCase() || 'idif',
        name: username.trim() || 'IDIF User',
      });
    }

    await mockDelay(null, 600, 1000);

    // Check registered users first
    const registered = mockUserRegistry[username.toLowerCase()];
    if (registered && registered.password === _password) {
      const session = makeSession(registered.user.id);
      await sessionStore.set(session.token);
      return { user: registered.user, session };
    }

    // Check built-in credentials
    if (
      username.toLowerCase() !== MOCK_CREDENTIALS.username ||
      _password !== MOCK_CREDENTIALS.password
    ) {
      throw new Error('Wrong ID or password.');
    }

    const session = makeSession(currentUser.id);
    await sessionStore.set(session.token);
    return { user: currentUser, session };
  },

  async signOut(): Promise<void> {
    if (isBackendLive) {
      await setSessionToken(null);
      return;
    }
    await sessionStore.delete();
    await mockDelay(null, 200, 400);
  },

  async getProfile(): Promise<User> {
    if (isBackendLive) return userFromIdentity();
    return mockDelay(currentUser, 400, 800);
  },

  /** expo-local-authentication biometric sign-in */
  async biometricSignIn(): Promise<{ user: User; session: AuthSession }> {
    if (isBackendLive) {
      await requireDeviceAuth('Unlock your IDIF wallet key');
      return liveSession();
    }
    await mockDelay(null, 600, 1000);
    const session = makeSession(currentUser.id);
    await sessionStore.set(session.token);
    return { user: currentUser, session };
  },

  /**
   * Create (or re-label) the wallet key and finish onboarding.
   *
   * The key itself is generated by the device (Ed25519 seed in SecureStore);
   * `walletKey()` is what the UI calls first so it can show the address, and
   * this method only writes the profile. Registering never rotates an existing
   * key — a fresh screen must not invalidate a funded identity.
   */
  async register(data: {
    name: string;
    email: string;
    username: string;
    /** True only when this flow just created the key (fresh signup). */
    keyIsNew?: boolean;
  }): Promise<{ user: User; session: AuthSession }> {
    if (isBackendLive) {
      const existing = await getIdentity();
      const profile: Partial<IdentityProfile> = {
        name: data.name,
        email: data.email,
        handle: data.username,
      };
      if (!existing) {
        await createIdentity(profile);
      } else {
        // Reusing a key that already signs records must not be possible from
        // an unattended device: the register screen is not a session bypass.
        if (!data.keyIsNew) {
          await requireDeviceAuth(
            'Authenticate to use the existing wallet key on this device',
          );
        }
        await updateIdentityProfile(profile);
      }
      return liveSession();
    }

    await mockDelay(null, 800, 1200);
    const newUser: User = {
      ...currentUser,
      id: 'usr_' + Math.random().toString(36).slice(2),
      name: data.name,
      email: data.email,
      username: data.username,
      tier: 'FREE',
      walletBalance: 0,
      joinedAt: new Date().toISOString(),
      projectCount: 0,
      collaboratorCount: 0,
    };
    mockUserRegistry[data.username.toLowerCase()] = { user: newUser, password: '' };
    const session = makeSession(newUser.id);
    await sessionStore.set(session.token);
    return { user: newUser, session };
  },

  /**
   * The wallet key of this device: create it on first use, otherwise return the
   * existing DID. Never rotates a key that already signs records.
   */
  async walletKey(profile?: Partial<IdentityProfile>): Promise<{ did: string; created: boolean }> {
    const existing = await getIdentity();
    if (existing) {
      if (profile) await updateIdentityProfile(profile);
      return { did: existing.did, created: false };
    }
    const identity = await createIdentity(profile ?? {});
    return { did: identity.did, created: true };
  },

  async requestPasswordReset(identifier: string): Promise<void> {
    if (isBackendLive) {
      // No server-side password exists; the account is the device key.
      throw new Error(
        'This account is secured by the wallet key on your device; there is no password to reset. Keep the key with the device backup.',
      );
    }
    await mockDelay(null, 600, 1000);
    if (!identifier.trim()) {
      throw new Error('Please enter your username or email.');
    }
  },

  async getStoredToken(): Promise<string | null> {
    if (isBackendLive) return getSessionToken();
    return sessionStore.get();
  },

  /** Live mode: the DID behind the device key (used by settings/account pages). */
  async getIdentityDid(): Promise<string | null> {
    if (!isBackendLive) return null;
    return (await getIdentity())?.did ?? null;
  },

  /** True when this device already holds the wallet key that signs records. */
  async hasWalletKey(): Promise<boolean> {
    if (!isBackendLive) return true;
    return (await getIdentity()) !== null;
  },

  /** Live mode: rotate/remove the local key (account deletion). */
  async forgetIdentity(): Promise<void> {
    await forgetIdentity();
  },
};

function makeSession(userId: string): AuthSession {
  return {
    userId,
    token: 'tok_' + Math.random().toString(36).slice(2),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  };
}
