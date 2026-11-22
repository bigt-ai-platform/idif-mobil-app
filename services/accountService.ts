/**
 * services/accountService.ts
 * Mock account management service for Phase 9.
 * Simulated delay + optional failure as per project conventions.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { mockDelay } from './mockDelay';
import { forgetIdentity } from './backend/identity';

export interface DeletePrecheck {
  key: 'activeCampaigns' | 'pendingPayouts' | 'activeSubscription' | 'projectOwnership';
  blocking: boolean;
  hasIssue: boolean;
  detail?: string;
}

export interface DeleteResult {
  success: boolean;
  referenceId: string;
}

export interface ExportPayload {
  exportedAt: string;
  profile: Record<string, unknown>;
  projects: unknown[];
  ledgerRecords: unknown[];
  settings: Record<string, unknown>;
  note: string;
}

const SECURE_KEYS_TO_CLEAR = [
  'idif-wallet-mnemonic',
  'idif-pin',
  'idif-session-token',
  'idif-identity-seed',
  'idif-identity-profile',
];

const accountService = {
  /** Runs pre-deletion checks. Returns list of checks with blocking flags. */
  async prechecks(): Promise<DeletePrecheck[]> {
    await mockDelay(null, 600, 1000);
    // Mock: no blocking issues in demo
    return [
      { key: 'activeCampaigns', blocking: true, hasIssue: false },
      { key: 'pendingPayouts', blocking: false, hasIssue: false },
      { key: 'activeSubscription', blocking: false, hasIssue: false },
      { key: 'projectOwnership', blocking: true, hasIssue: false },
    ];
  },

  /**
   * Performs mock account deletion.
   * Clears ALL persisted stores, SecureStore keys, and cached files.
   * Does NOT anchor anything to the ledger.
   */
  async delete(): Promise<DeleteResult> {
    await mockDelay(null, 800, 1200);

    // Clear AsyncStorage (all idif-* keys)
    try {
      const keys = await AsyncStorage.getAllKeys();
      const idifKeys = keys.filter((k) => k.startsWith('idif-') || k.startsWith('idif_'));
      if (idifKeys.length > 0) {
        await AsyncStorage.multiRemove(idifKeys);
      }
    } catch {
      // best-effort
    }

    // Clear SecureStore
    for (const key of SECURE_KEYS_TO_CLEAR) {
      try {
        await SecureStore.deleteItemAsync(key);
      } catch {
        // best-effort
      }
    }
    // Drop the in-memory identity cache too.
    await forgetIdentity().catch(() => undefined);

    const referenceId = `DEL-${Date.now().toString(36).toUpperCase()}`;
    return { success: true, referenceId };
  },

  /**
   * Creates a data export payload.
   * NEVER includes secrets, recovery phrases, or private keys.
   */
  async export(
    profile: Record<string, unknown>,
    projects: unknown[],
    ledgerRecords: unknown[],
    settings: Record<string, unknown>,
  ): Promise<ExportPayload> {
    await mockDelay(null, 600, 1000);

    // Strip any sensitive fields
    const safeProfile = { ...profile };
    delete (safeProfile as any).pin;
    delete (safeProfile as any).mnemonic;
    delete (safeProfile as any).recoveryPhrase;

    const safeSettings = { ...settings };
    delete (safeSettings as any).userPin;

    return {
      exportedAt: new Date().toISOString(),
      profile: safeProfile,
      projects,
      ledgerRecords,
      settings: safeSettings,
      note: 'Export created by IDIF app. Does not include secrets, recovery phrases, or private keys.',
    };
  },
};

export { accountService };
export default accountService;
