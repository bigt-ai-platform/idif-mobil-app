import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User, AuthSession } from '@/types';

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

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      session: null,
      isAuthenticated: false,
      hasSeenOnboarding: false,
      hasHydrated: false,
      walletLocked: true,
      activeDid: 'did:idif:neelesh-chaudhary',
      personaName: 'Neelesh Chaudhary',
      setPersona: (name, role, did) => set((state) => ({ personaName: name, activeDid: did, user: state.user ? { ...state.user, name, role } : state.user })),
      backgroundedAt: null,
      lockWallet: () => set({ walletLocked: true }),
      unlockWallet: () => set({ walletLocked: false, backgroundedAt: null }),
      markBackgrounded: () => set({ backgroundedAt: Date.now() }),
      resumeFromBackground: () => set((state) => state.backgroundedAt && Date.now() - state.backgroundedAt >= 5 * 60 * 1000 ? { walletLocked: true, backgroundedAt: null } : { backgroundedAt: null }),
      setAuth: (user, session) =>
        set({ user, session, isAuthenticated: true }),
      clearAuth: () =>
        set({ user: null, session: null, isAuthenticated: false, walletLocked: true }),
      signOut: () =>
        set({ user: null, session: null, isAuthenticated: false, walletLocked: true }),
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
            activeDid: 'did:idif:neelesh-chaudhary',
            personaName: 'Neelesh Chaudhary',
            backgroundedAt: null,
            consentVersion: 0,
            consentTimestamp: null,
            riskAckCount: 0,
          } as AuthState;
        }
        return persistedState as AuthState;
      },
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    }
  )
);
