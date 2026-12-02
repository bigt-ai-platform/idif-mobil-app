import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User, AuthSession } from '@/types';
import { isBackendLive } from '@/constants/config';
import { DEFAULT_DEMO_PERSONA } from '@/data/demoProfiles';

interface AuthState {
  user: User | null;
  session: AuthSession | null;
  isAuthenticated: boolean;
  hasSeenOnboarding: boolean;
  hasHydrated: boolean;
  walletLocked: boolean;
  activeDid: string;
  personaName: string;
  setPersona: (name: string, role: import('@/types/user').Role, did: string) => void;
  backgroundedAt: number | null;
  lockWallet: () => void;
  unlockWallet: () => void;
  markBackgrounded: () => void;
  resumeFromBackground: () => void;
  setAuth: (user: User, session: AuthSession) => void;
  clearAuth: () => void;
  signOut: () => void;
  setHasSeenOnboarding: (seen: boolean) => void;
  setHasHydrated: (hydrated: boolean) => void;
  setRole: (role: import('@/types/user').Role) => void;
  /** Version of legal docs the user last consented to (0 = never) */
  consentVersion: number;
  /** Timestamp (ms) when the user accepted the current consent version */
  consentTimestamp: number | null;
  setConsent: (version: number) => void;
  /** How many times the risk disclosure has been shown/acknowledged */
  riskAckCount: number;
  incrementRiskAck: () => void;
}

/**
 * A live build must never start signed in as a demo persona. Mock and developer
 * builds keep the seeded persona so the local walkthrough still works.
 */
const fallbackDid = isBackendLive ? '' : DEFAULT_DEMO_PERSONA.did;
const fallbackName = isBackendLive ? '' : DEFAULT_DEMO_PERSONA.name;

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      session: null,
      isAuthenticated: false,
      hasSeenOnboarding: false,
      hasHydrated: false,
      walletLocked: true,
      activeDid: fallbackDid,
      personaName: fallbackName,
      setPersona: (name, role, did) => set((state) => ({ personaName: name, activeDid: did, user: state.user ? { ...state.user, name, role } : state.user })),
      backgroundedAt: null,
      lockWallet: () => set({ walletLocked: true }),
      unlockWallet: () => set({ walletLocked: false, backgroundedAt: null }),
      markBackgrounded: () => set({ backgroundedAt: Date.now() }),
      resumeFromBackground: () => set((state) => state.backgroundedAt && Date.now() - state.backgroundedAt >= 5 * 60 * 1000 ? { walletLocked: true, backgroundedAt: null } : { backgroundedAt: null }),
      setAuth: (user, session) =>
        set((state) => ({
          user,
          session,
          isAuthenticated: true,
          // Live mode authenticates as a did:key identity; bind the active DID
          // to it so every projection is scoped to the signed-in account.
          activeDid: user.id.startsWith('did:') ? user.id : state.activeDid,
          personaName: user.id.startsWith('did:') ? user.name : state.personaName,
          // Native E2E builds skip the OS credential prompt so the suite can
          // exercise signing flows without a device PIN.
          walletLocked:
            process.env.EXPO_PUBLIC_E2E === '1' ? false : state.walletLocked,
        })),
      clearAuth: () =>
        set({
          user: null,
          session: null,
          isAuthenticated: false,
          walletLocked: true,
          activeDid: fallbackDid,
          personaName: fallbackName,
        }),
      signOut: () =>
        set({
          user: null,
          session: null,
          isAuthenticated: false,
          walletLocked: true,
          activeDid: fallbackDid,
          personaName: fallbackName,
        }),
      setHasSeenOnboarding: (seen) => set({ hasSeenOnboarding: seen }),
      setHasHydrated: (hydrated) => set({ hasHydrated: hydrated }),
      setRole: (role) => set((state) => ({ user: state.user ? { ...state.user, role } : state.user })),
      consentVersion: 0,
      consentTimestamp: null,
      setConsent: (version) => set({ consentVersion: version, consentTimestamp: Date.now() }),
      riskAckCount: 0,
      incrementRiskAck: () => set((s) => ({ riskAckCount: s.riskAckCount + 1 })),
    }),
    {
      name: 'idif-auth',
      version: 3,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState, version) => {
        if (version < 3 && persistedState && typeof persistedState === 'object') {
          return {
            ...(persistedState as Partial<AuthState>),
            walletLocked: true,
            activeDid: fallbackDid,
            personaName: fallbackName,
            backgroundedAt: null,
            consentVersion: 0,
            consentTimestamp: null,
            riskAckCount: 0,
          } as AuthState;
        }
        return persistedState as AuthState;
      },
      onRehydrateStorage: () => (state) => {
        // A demo persona persisted by an older developer build must not sign a
        // live release in as that identity. Live identities are did:key values
        // created on this device.
        if (
          state &&
          isBackendLive &&
          state.activeDid &&
          !state.activeDid.startsWith('did:key:')
        ) {
          useAuthStore.setState({ activeDid: '', personaName: '' });
        }
        // Persist rehydrates during module import, before the first React
        // commit; defer so setHasHydrated cannot update an unmounted component.
        if (state) setTimeout(() => state.setHasHydrated(true), 0);
      },
    }
  )
);
