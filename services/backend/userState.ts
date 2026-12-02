/**
 * Server-backed user preferences.
 *
 * Follows, blocks, read notifications and the file-vault index used to live
 * only in AsyncStorage, so a reinstall lost them. These helpers mirror the
 * local cache into the IDIF backend (`/user-state/:key`) and are intentionally
 * best-effort: a network failure must not break the action that changed the
 * preference locally.
 */
import { isBackendLive } from './config';

export const USER_STATE_KEYS = {
  follows: 'follows',
  blocks: 'blocks',
  readNotifications: 'notifications-read',
  dismissedNotifications: 'notifications-dismissed',
  vaultFiles: 'vault-files',
} as const;

export type UserStateKey = (typeof USER_STATE_KEYS)[keyof typeof USER_STATE_KEYS];

export async function loadUserState<T>(key: UserStateKey): Promise<T | null> {
  if (!isBackendLive) return null;
  try {
    const { getJson } = await import('./http');
    const body = await getJson<{ value: T | null }>(
      'idif',
      `/user-state/${encodeURIComponent(key)}`,
    );
    return body.value ?? null;
  } catch (error) {
    console.warn(`user-state: could not load ${key}`, error);
    return null;
  }
}

export async function saveUserState<T>(key: UserStateKey, value: T): Promise<void> {
  if (!isBackendLive) return;
  try {
    const { request } = await import('./http');
    await request('idif', `/user-state/${encodeURIComponent(key)}`, {
      method: 'PUT',
      body: { value },
    });
  } catch (error) {
    // The local cache is still correct; retry on the next mutation or sync.
    console.warn(`user-state: could not save ${key}`, error);
  }
}
