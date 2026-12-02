/**
 * store/blockedStore.ts
 * Persisted store of blocked user DIDs.
 * Blocked users are filtered out of feed, search, people, matches, messages and invites
 * via the central useBlockedFilter selector — not per-screen.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  saveUserState,
  USER_STATE_KEYS,
} from '@/services/backend/userState';

interface BlockedState {
  blockedDids: string[];
  block: (did: string) => void;
  unblock: (did: string) => void;
  isBlocked: (did: string) => boolean;
}

export const useBlockedStore = create<BlockedState>()(
  persist(
    (set, get) => ({
      blockedDids: [],
      block: (did) =>
        set((s) => {
          const blockedDids = s.blockedDids.includes(did)
            ? s.blockedDids
            : [...s.blockedDids, did];
          void saveUserState(USER_STATE_KEYS.blocks, blockedDids);
          return { blockedDids };
        }),
      unblock: (did) =>
        set((s) => {
          const blockedDids = s.blockedDids.filter((d) => d !== did);
          void saveUserState(USER_STATE_KEYS.blocks, blockedDids);
          return { blockedDids };
        }),
      isBlocked: (did) => get().blockedDids.includes(did),
    }),
    {
      name: 'idif-blocked',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
