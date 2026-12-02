/**
 * services/accountService.ts
 * Account deletion and data export.
 *
 * In live mode the checks read the backend projections so an owner cannot
 * delete the only signing key for a live project or campaign. Deletion reports
 * incomplete cleanup instead of claiming success.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { mockDelay } from './mockDelay';
import { forgetIdentity, getIdentity } from './backend/identity';
import { isBackendLive } from './backend/config';
import {
  getProject,
  listCampaigns,
  listProjects,
  listSubscriptions,
  deleteAccountData,
} from './backend/api';
import { deleteWalletContent } from '@/lib/wallet/storage';
import {
  buildAccountExportPayload,
  type AccountExportPayload,
  type AccountExportSelection,
} from './accountExport';

export interface DeletePrecheck {
  key:
    | 'activeCampaigns'
    | 'pendingPayouts'
    | 'activeSubscription'
    | 'projectOwnership'
    | 'verification';
  blocking: boolean;
  hasIssue: boolean;
  /** True when the check could not be completed (treat as blocking). */
  unavailable?: boolean;
  detail?: string;
}

export interface DeleteResult {
  success: boolean;
  referenceId: string;
  /** Human-readable cleanup steps that failed; empty on success. */
  failures: string[];
}

export type ExportPayload = AccountExportPayload;

export interface ExportInput {
  did: string;
  profile: Record<string, unknown>;
  settings: Record<string, unknown>;
  selection: AccountExportSelection;
  serverData?: unknown;
  now?: Date;
}

// Legacy keys from earlier builds. The signing seed, profile and session are
// removed by `forgetIdentity()` (tracked separately below).
const SECURE_KEYS_TO_CLEAR = ['idif-wallet-mnemonic', 'idif-pin'];

const accountService = {
  /** Runs pre-deletion checks. Returns list of checks with blocking flags. */
  async prechecks(): Promise<DeletePrecheck[]> {
    if (isBackendLive) {
      try {
        // Never create a new identity just to run deletion checks.
        const identity = await getIdentity();
        if (!identity) {
          return [
            {
              key: 'verification',
              blocking: true,
              hasIssue: true,
              unavailable: true,
            },
          ];
        }
        const identityDid = identity.did;
        const [campaigns, projects, subscriptions] = await Promise.all([
          listCampaigns({ did: identityDid, limit: 200 }),
          listProjects({ did: identityDid, limit: 200 }),
          listSubscriptions(identityDid),
        ]);

        const openCampaigns = campaigns.filter(
          (campaign) =>
            campaign.owner === identityDid && campaign.status !== 'closed',
        );
        const ownedProjects = projects.filter(
          (project) => project.owner === identityDid,
        );
        const details = ownedProjects.length <= 25
          ? await Promise.allSettled(
              ownedProjects.map((project) => getProject(project.projectId)),
            )
          : [];
        const detailFailed = details.some((result) => result.status === 'rejected');
        const pendingPayouts = details.some(
          (result) =>
            result.status === 'fulfilled' &&
            result.value.payouts.some(
              (payout) =>
                payout.payer === identityDid && payout.status !== 'settled',
            ),
        );
        const activeSubscription = subscriptions.some(
          (subscription) =>
            subscription.active && subscription.status !== 'expired',
        );

        const checks: DeletePrecheck[] = [
          {
            key: 'activeCampaigns',
            blocking: true,
            hasIssue: openCampaigns.length > 0,
          },
          {
            key: 'pendingPayouts',
            blocking: false,
            hasIssue: pendingPayouts,
          },
          {
            key: 'activeSubscription',
            blocking: false,
            hasIssue: activeSubscription,
          },
          {
            key: 'projectOwnership',
            blocking: true,
            hasIssue: ownedProjects.length > 0,
          },
        ];

        if (detailFailed) {
          checks.push({
            key: 'verification',
            blocking: true,
            hasIssue: true,
            unavailable: true,
          });
        }
        return checks;
      } catch {
        // Never tell the user "all clear" when the backend could not be read.
        return [
          {
            key: 'verification',
            blocking: true,
            hasIssue: true,
            unavailable: true,
          },
        ];
      }
    }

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
   * Performs account deletion.
   * Clears ALL persisted stores, SecureStore keys, and the encrypted wallet
   * file. Does NOT anchor anything to the ledger.
   */
  async delete(): Promise<DeleteResult> {
    if (!isBackendLive) await mockDelay(null, 800, 1200);

    const failures: string[] = [];

    // Delete server-side projections first. Wiping the device without telling
    // the backend would leave the DID discoverable in /projects and /ip.
    let serverReference: string | null = null;
    if (isBackendLive) {
      try {
        const result = await deleteAccountData();
        serverReference = result.referenceId;
      } catch {
        failures.push('server account');
      }
    }
    if (failures.length > 0) {
      return { success: false, referenceId: '', failures };
    }

    // The encrypted wallet file and its device key.
    try {
      await deleteWalletContent();
    } catch {
      failures.push('wallet file');
    }

    // Clear AsyncStorage (all idif-* keys).
    try {
      const keys = await AsyncStorage.getAllKeys();
      const idifKeys = keys.filter((k) => k.startsWith('idif-') || k.startsWith('idif_'));
      if (idifKeys.length > 0) {
        await AsyncStorage.multiRemove(idifKeys);
      }
    } catch {
      failures.push('local data');
    }

    // Clear SecureStore.
    for (const key of SECURE_KEYS_TO_CLEAR) {
      try {
        await SecureStore.deleteItemAsync(key);
      } catch {
        failures.push(`secure item ${key}`);
      }
    }

    // Drop the in-memory identity cache too.
    try {
      await forgetIdentity();
    } catch {
      failures.push('signing key');
    }

    const referenceId =
      serverReference ?? `DEL-${Date.now().toString(36).toUpperCase()}`;
    return { success: failures.length === 0, referenceId, failures };
  },

  /**
   * Creates a data export payload.
   * NEVER includes secrets, recovery phrases, private keys or session tokens.
   */
  async export(input: ExportInput): Promise<ExportPayload> {
    return buildAccountExportPayload(input);
  },
};

export { accountService };
export default accountService;
