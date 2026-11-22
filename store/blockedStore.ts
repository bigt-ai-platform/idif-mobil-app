/**
 * store/blockedStore.ts
 * Persisted store of blocked user DIDs.
 * Blocked users are filtered out of feed, search, people, matches, messages and invites
 * via the central useBlockedFilter selector — not per-screen.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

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
        set((s) =>
          s.blockedDids.includes(did)
            ? s
            : { blockedDids: [...s.blockedDids, did] },
        ),
      unblock: (did) =>
        set((s) => ({
          blockedDids: s.blockedDids.filter((d) => d !== did),
        })),
      isBlocked: (did) => get().blockedDids.includes(did),
    }),
    {
      name: 'idif-blocked',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
