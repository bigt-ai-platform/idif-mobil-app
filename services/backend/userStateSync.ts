/**
 * Reconcile server-backed preferences on launch.
 *
 * The stores remain the fast local cache; this pulls the last server copy so a
 * reinstall (or a second device) restores follows, blocks and notification
 * read state.
 */
import { isBackendLive } from './config';
import { loadUserState, USER_STATE_KEYS } from './userState';
import { useProfileStore } from '@/store/profileStore';
import { useBlockedStore } from '@/store/blockedStore';

export async function syncUserStateFromServer(): Promise<void> {
  if (!isBackendLive) return;
  const [follows, blocks, readNotifications, dismissedNotifications] =
    await Promise.all([
      loadUserState<string[]>(USER_STATE_KEYS.follows),
      loadUserState<string[]>(USER_STATE_KEYS.blocks),
      loadUserState<string[]>(USER_STATE_KEYS.readNotifications),
      loadUserState<string[]>(USER_STATE_KEYS.dismissedNotifications),
    ]);

  if (Array.isArray(follows)) {
    useProfileStore.setState({ followingDids: follows });
  }
  if (Array.isArray(readNotifications)) {
    useProfileStore.setState({ readNotificationIds: readNotifications });
  }
  if (Array.isArray(dismissedNotifications)) {
    useProfileStore.setState({ dismissedNotificationIds: dismissedNotifications });
  }
  if (Array.isArray(blocks)) {
    useBlockedStore.setState({ blockedDids: blocks });
  }
}
