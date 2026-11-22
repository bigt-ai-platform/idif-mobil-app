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

const SESSION_KEY = 'idif_session_token';

/** Legacy demo credentials (mock mode only). */
const MOCK_CREDENTIALS = {
  pschentrixId: 'neelesh',
  password: 'Idif@2026',
};

const MOCK_SMART_ID_PIN = '123456';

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
  await syncBackendState(user.id).catch(() => undefined);
  return { user, session: sessionFor(user.id, token) };
}

export const authService = {
  async signIn(
    pschentrixId: string,
    _password: string
  ): Promise<{ user: User; session: AuthSession }> {
    if (isBackendLive) {
      // The device key is the account; the handle only labels the profile.
      return liveSession({
        handle: pschentrixId.trim().toLowerCase() || 'idif',
        name: pschentrixId.trim() || 'IDIF User',
      });
    }

    await mockDelay(null, 600, 1000);

    // Check registered users first
    const registered = mockUserRegistry[pschentrixId.toLowerCase()];
    if (registered && registered.password === _password) {
      const session = makeSession(registered.user.id);
      await SecureStore.setItemAsync(SESSION_KEY, session.token);
      return { user: registered.user, session };
    }

    // Check built-in credentials
    if (
      pschentrixId.toLowerCase() !== MOCK_CREDENTIALS.pschentrixId ||
      _password !== MOCK_CREDENTIALS.password
    ) {
      throw new Error('Wrong ID or password.');
    }

    const session = makeSession(currentUser.id);
    await SecureStore.setItemAsync(SESSION_KEY, session.token);
    return { user: currentUser, session };
  },

  async signOut(): Promise<void> {
    if (isBackendLive) {
      await setSessionToken(null);
      return;
    }
    await SecureStore.deleteItemAsync(SESSION_KEY);
    await mockDelay(null, 200, 400);
  },

  async getProfile(): Promise<User> {
    if (isBackendLive) return userFromIdentity();
    return mockDelay(currentUser, 400, 800);
  },

  /** expo-local-authentication biometric sign-in */
  async biometricSignIn(): Promise<{ user: User; session: AuthSession }> {
    if (isBackendLive) return liveSession();
    await mockDelay(null, 600, 1000);
    const session = makeSession(currentUser.id);
    await SecureStore.setItemAsync(SESSION_KEY, session.token);
    return { user: currentUser, session };
  },

  /** 6-digit Smart ID PIN sign-in */
  async pinSignIn(pin: string): Promise<{ user: User; session: AuthSession }> {
    if (isBackendLive) return liveSession();
    await mockDelay(null, 600, 900);
    if (pin !== MOCK_SMART_ID_PIN) {
      throw new Error('Incorrect PIN. Please try again.');
    }
    const session = makeSession(currentUser.id);
    await SecureStore.setItemAsync(SESSION_KEY, session.token);
    return { user: currentUser, session };
  },

  async register(data: {
    name: string;
    email: string;
    pschentrixId: string;
    password: string;
  }): Promise<{ user: User; session: AuthSession }> {
    if (isBackendLive) {
      // A fresh install has no identity yet. If one exists, keep it — a
      // registration screen must never silently rotate a funded key.
      const existing = await getIdentity();
      const profile: Partial<IdentityProfile> = {
        name: data.name,
        email: data.email,
        handle: data.pschentrixId,
      };
      if (!existing) {
        await createIdentity(profile);
      } else {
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
      username: data.pschentrixId,
      tier: 'FREE',
      walletBalance: 0,
      joinedAt: new Date().toISOString(),
      projectCount: 0,
      collaboratorCount: 0,
    };
    mockUserRegistry[data.pschentrixId.toLowerCase()] = {
      user: newUser,
      password: data.password,
    };
    const session = makeSession(newUser.id);
    await SecureStore.setItemAsync(SESSION_KEY, session.token);
    return { user: newUser, session };
  },

  async requestPasswordReset(identifier: string): Promise<void> {
    if (isBackendLive) {
      // No server-side password exists; the account is the device key.
      throw new Error(
        'This account is secured by a device key and cannot be reset. Restore your wallet key backup instead.',
      );
    }
    await mockDelay(null, 600, 1000);
    if (!identifier.trim()) {
      throw new Error('Please enter your Pschentrix ID or email.');
    }
  },

  async getStoredToken(): Promise<string | null> {
    if (isBackendLive) return getSessionToken();
    return SecureStore.getItemAsync(SESSION_KEY);
  },

  /** Live mode: the DID behind the device key (used by settings/account pages). */
  async getIdentityDid(): Promise<string | null> {
    if (!isBackendLive) return null;
    return (await getIdentity())?.did ?? null;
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
