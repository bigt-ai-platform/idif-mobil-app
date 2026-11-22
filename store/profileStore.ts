import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface ProfileState {
  followingDids: string[];
  readNotificationIds: string[];
  dismissedNotificationIds: string[];
  recentSearches: string[];
  follow: (did: string) => void;
  unfollow: (did: string) => void;
  isFollowing: (did: string) => boolean;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: (ids: string[]) => void;
  dismissNotification: (id: string) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set, get) => ({
      followingDids: ['did:idif:ben-iro', 'did:idif:priya-sharma'],
      readNotificationIds: [],
      dismissedNotificationIds: [],
      recentSearches: [
        'Open projects looking for CAD',
        'Campaigns ending soon',
        'Patents in water technology',
      ],

      follow: (did: string) =>
        set((state) => ({
          followingDids: state.followingDids.includes(did)
            ? state.followingDids
            : [...state.followingDids, did],
        })),

      unfollow: (did: string) =>
        set((state) => ({
          followingDids: state.followingDids.filter((d) => d !== did),
        })),

      isFollowing: (did: string) => get().followingDids.includes(did),

      markNotificationRead: (id: string) =>
        set((state) => ({
          readNotificationIds: state.readNotificationIds.includes(id)
            ? state.readNotificationIds
            : [...state.readNotificationIds, id],
        })),

      markAllNotificationsRead: (ids: string[]) =>
        set((state) => ({
          readNotificationIds: Array.from(new Set([...state.readNotificationIds, ...ids])),
        })),

      dismissNotification: (id: string) =>
        set((state) => ({
          dismissedNotificationIds: state.dismissedNotificationIds.includes(id)
            ? state.dismissedNotificationIds
            : [...state.dismissedNotificationIds, id],
        })),

      addRecentSearch: (query: string) => {
        const trimmed = query.trim();
        if (!trimmed) return;
        set((state) => {
          const filtered = state.recentSearches.filter((s) => s.toLowerCase() !== trimmed.toLowerCase());
          return { recentSearches: [trimmed, ...filtered].slice(0, 8) };
        });
      },

      clearRecentSearches: () => set({ recentSearches: [] }),
    }),
    {
      name: 'idif-profile-store',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
