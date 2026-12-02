import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  saveUserState,
  USER_STATE_KEYS,
} from '@/services/backend/userState';

interface ProfileState {
  followingDids: string[];
  readNotificationIds: string[];
  dismissedNotificationIds: string[];
  recentSearches: string[];
  /** Invite code from a /join link opened before sign-in. */
  pendingInviteCode: string | null;
  /** Campaign id from a /c link opened before sign-in. */
  pendingCampaignId: string | null;
  follow: (did: string) => void;
  unfollow: (did: string) => void;
  isFollowing: (did: string) => boolean;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (ids: string[]) => void;
  dismissNotification: (id: string) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  setPendingInviteCode: (code: string | null) => void;
  setPendingCampaignId: (id: string | null) => void;
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set, get) => ({
      followingDids: [],
      readNotificationIds: [],
      dismissedNotificationIds: [],
      recentSearches: [
        'Open projects looking for CAD',
        'Campaigns ending soon',
        'Patents in water technology',
      ],
      pendingInviteCode: null,
      pendingCampaignId: null,

      follow: (did: string) =>
        set((state) => {
          const followingDids = state.followingDids.includes(did)
            ? state.followingDids
            : [...state.followingDids, did];
          void saveUserState(USER_STATE_KEYS.follows, followingDids);
          return { followingDids };
        }),

      unfollow: (did: string) =>
        set((state) => {
          const followingDids = state.followingDids.filter((d) => d !== did);
          void saveUserState(USER_STATE_KEYS.follows, followingDids);
          return { followingDids };
        }),

      isFollowing: (did: string) => get().followingDids.includes(did),

      markNotificationRead: (id: string) =>
        set((state) => {
          const readNotificationIds = state.readNotificationIds.includes(id)
            ? state.readNotificationIds
            : [...state.readNotificationIds, id];
          void saveUserState(USER_STATE_KEYS.readNotifications, readNotificationIds);
          return { readNotificationIds };
        }),

      markAllNotificationsRead: (ids: string[]) =>
        set((state) => {
          const readNotificationIds = Array.from(
            new Set([...state.readNotificationIds, ...ids]),
          );
          void saveUserState(USER_STATE_KEYS.readNotifications, readNotificationIds);
          return { readNotificationIds };
        }),

      dismissNotification: (id: string) =>
        set((state) => {
          const dismissedNotificationIds = state.dismissedNotificationIds.includes(id)
            ? state.dismissedNotificationIds
            : [...state.dismissedNotificationIds, id];
          void saveUserState(
            USER_STATE_KEYS.dismissedNotifications,
            dismissedNotificationIds,
          );
          return { dismissedNotificationIds };
        }),

      addRecentSearch: (query: string) => {
        const trimmed = query.trim();
        if (!trimmed) return;
        set((state) => {
          const filtered = state.recentSearches.filter((s) => s.toLowerCase() !== trimmed.toLowerCase());
          return { recentSearches: [trimmed, ...filtered].slice(0, 8) };
        });
      },

      clearRecentSearches: () => set({ recentSearches: [] }),
      setPendingInviteCode: (pendingInviteCode) => set({ pendingInviteCode }),
      setPendingCampaignId: (pendingCampaignId) => set({ pendingCampaignId }),
    }),
    {
      name: 'idif-profile-store',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
