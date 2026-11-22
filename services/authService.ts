import { mockDelay, getSimulateFailure } from './mockDelay';
import { currentUser } from '@/data/user';
import type { User, AuthSession } from '@/types';
import * as SecureStore from 'expo-secure-store';

const SESSION_KEY = 'idif_session_token';

/** Credentials spec from Phase 1 requirements */
const MOCK_CREDENTIALS = {
  pschentrixId: 'neelesh',
  password: 'Idif@2026',
};

const MOCK_SMART_ID_PIN = '123456';

/** In-memory registry for newly registered users in this session */
const mockUserRegistry: Record<string, { user: User; password: string }> = {};

export const authService = {
  async signIn(
    pschentrixId: string,
    password: string
  ): Promise<{ user: User; session: AuthSession }> {
    await mockDelay(null, 600, 1000);

    // Check registered users first
    const registered = mockUserRegistry[pschentrixId.toLowerCase()];
    if (registered && registered.password === password) {
      const session = makeSession(registered.user.id);
      await SecureStore.setItemAsync(SESSION_KEY, session.token);
      return { user: registered.user, session };
    }

    // Check built-in credentials
    if (
      pschentrixId.toLowerCase() !== MOCK_CREDENTIALS.pschentrixId ||
      password !== MOCK_CREDENTIALS.password
    ) {
      throw new Error('Wrong ID or password.');
    }

    const session = makeSession(currentUser.id);
    await SecureStore.setItemAsync(SESSION_KEY, session.token);
    return { user: currentUser, session };
  },

  async signOut(): Promise<void> {
    await SecureStore.deleteItemAsync(SESSION_KEY);
    await mockDelay(null, 200, 400);
  },

  async getProfile(): Promise<User> {
    return mockDelay(currentUser, 400, 800);
  },

  /** expo-local-authentication biometric sign-in */
  async biometricSignIn(): Promise<{ user: User; session: AuthSession }> {
    await mockDelay(null, 600, 1000);
    const session = makeSession(currentUser.id);
    await SecureStore.setItemAsync(SESSION_KEY, session.token);
    return { user: currentUser, session };
  },

  /** 6-digit Smart ID PIN sign-in */
  async pinSignIn(pin: string): Promise<{ user: User; session: AuthSession }> {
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
    await mockDelay(null, 600, 1000);
    // No real email sent in mock — just simulates success
    if (!identifier.trim()) {
      throw new Error('Please enter your Pschentrix ID or email.');
    }
  },

  async getStoredToken(): Promise<string | null> {
    return SecureStore.getItemAsync(SESSION_KEY);
  },
};

function makeSession(userId: string): AuthSession {
  return {
    userId,
    token: 'tok_' + Math.random().toString(36).slice(2),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
  };
}
