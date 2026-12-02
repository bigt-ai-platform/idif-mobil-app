import type { ChainStatus, RecordType, SignedRecord } from '@/types/records';
import { useSettingsStore } from '@/store/settingsStore';
import { mockDelay } from '@/services/mockDelay';
import { useAuthStore } from '@/store/authStore';
import { useLedgerStore } from '@/store/ledgerStore';
import { validateRecord } from '@/domain/validators';
import { isBackendLive } from './backend/config';
import { buildSocialRecord, postSignedRecord, randomHex } from './backend/records';
import { createProject, registerIp as registerLiveIp } from './backend/api';
import { utf8 } from './backend/did';
import { syncBackendState } from './backend/sync';

let statusListeners: (() => void)[] = [];
const notify = () => statusListeners.forEach((fn) => fn());

/**
 * Live mode: turn the app's record write into a signed `social.*` record,
 * anchor it through the graph-indexer, then refresh the local projection cache.
 */
async function anchorLive<T extends RecordType>(
  type: T,
  payload: SignedRecord<T>['payload'],
  options?: { from?: string; to?: string }
): Promise<Pick<SignedRecord<T>, 'txid' | 'status'>> {
  const auth = useAuthStore.getState();
  if (auth.walletLocked) throw new Error('WALLET_LOCKED');
  const from = options?.from ?? auth.activeDid;
  const p = payload as unknown as Record<string, unknown>;

  // A project is a group + metadata. The backend owns group-id generation so
  // two publishes can never collide on a placeholder id.
  if (type === 'project') {
    const created = await createProject({
      title: String(p.title ?? ''),
      stage: typeof p.stage === 'string' ? p.stage : undefined,
      ipId: typeof p.ipId === 'string' ? p.ipId : undefined,
      summary: typeof p.summary === 'string' ? p.summary : undefined,
      visibility:
        p.visibility === 'private' || p.visibility === 'invite' || p.visibility === 'public'
          ? p.visibility
          : undefined,
    });
    await syncBackendState(from).catch((error) => console.warn('backend sync failed', error));
    notify();
    return { txid: created.txid, status: created.status };
  }

  const to =
    options?.to ??
    (typeof p.ipId === 'string' ? p.ipId : undefined) ??
    (typeof p.projectId === 'string' ? p.projectId : undefined) ??
    (typeof p.groupId === 'string' ? p.groupId : undefined) ??
    (typeof p.campaignId === 'string' ? p.campaignId : undefined) ??
    'record-target';

  const record = buildSocialRecord(type, payload, from, to);
  const anchored = await postSignedRecord(record);
  await syncBackendState(from).catch((error) => console.warn('backend sync failed', error));
  notify();
  return { txid: anchored.txid, status: anchored.status };
}

export const chainService = {
  /**
   * Register an IP asset.
   *
   * The caller passes the digest of the bytes it is publishing. In live mode
   * the dai `registerIp` path generates the authoritative ipId; mock mode keeps
   * the local simulator but still commits to the same content digest.
   */
  async registerIpAsset(input: {
    title: string;
    kind: string;
    authors: string[];
    license: string;
    jurisdictions: string[];
    docCid: string;
    docHash: string;
    abstract?: string;
    /** Optional fixed id for the mock ledger (retry-safe). */
    mockIpId?: string;
  }): Promise<{ ipId: string; txid: string; status: 'pending' | 'confirmed' }> {
    const auth = useAuthStore.getState();
    if (auth.walletLocked) throw new Error('WALLET_LOCKED');

    if (isBackendLive) {
      const result = await registerLiveIp({
        title: input.title,
        ipKind: input.kind,
        authors: input.authors,
        license: input.license,
        jurisdictions: input.jurisdictions,
        docCid: input.docCid,
        docHash: input.docHash,
        abstractBytes: input.abstract ? utf8(input.abstract) : undefined,
      });
      return { ipId: result.ipId, txid: result.txid, status: result.status };
    }

    const ipId = input.mockIpId ?? randomHex(16);
    const result = await chainService.anchor(
      'ip-register',
      {
        ipId,
        title: input.title,
        abstractCid: '',
        docCid: input.docCid,
        docHash: input.docHash,
        kind: input.kind as never,
        authors: input.authors,
        license: input.license as never,
        jurisdictions: input.jurisdictions,
        version: 1,
      },
      { from: auth.activeDid, to: ipId },
    );
    if (result.status === 'rejected') {
      throw new Error('The chain simulator rejected this record.');
    }
    return { ipId, txid: result.txid, status: 'confirmed' };
  },

  async anchor<T extends RecordType>(type: T, payload: SignedRecord<T>['payload'], options?: { from?: string; to?: string }): Promise<Pick<SignedRecord<T>, 'txid' | 'status'>> {
    if (isBackendLive) return anchorLive(type, payload, options);

    const auth = useAuthStore.getState();
    if (auth.walletLocked) throw new Error('WALLET_LOCKED');
    const from = options?.from ?? auth.activeDid ?? 'did:idif:local-user';
    const to = options?.to ?? (payload as unknown as { ipId?: string; projectId?: string; groupId?: string; campaignId?: string }).ipId ?? (payload as unknown as { projectId?: string }).projectId ?? (payload as unknown as { groupId?: string }).groupId ?? (payload as unknown as { campaignId?: string }).campaignId ?? 'record-target';
    const txid = `0x${Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('')}`;
    const record: SignedRecord<T> = { type, from, to, ts: new Date().toISOString(), payload, sig: `mldsa-mock:${txid.slice(2, 18)}`, sigScheme: 'mldsa-mock', txid, status: 'pending', final: false };
    const current = useLedgerStore.getState().records;
    const validation = validateRecord(record, { records: current });
    if (!validation.ok) { record.status = 'rejected'; record.final = true; record.rejectReason = validation.reason; }
    useLedgerStore.getState().append(record as SignedRecord);
    notify();
    if (record.status === 'rejected') return { txid, status: 'rejected' };
    void new Promise<void>((resolve) => setTimeout(resolve, 3000 + Math.random() * 3000)).then(() => {
      const status: ChainStatus = useSettingsStore.getState().simulateFailure ? 'rejected' : 'confirmed';
      useLedgerStore.getState().update(txid, { status, final: true, ...(status === 'rejected' ? { rejectReason: 'The chain simulator rejected this record.' } : {}), block: 19482910, confirmations: status === 'confirmed' ? 6 : 0 });
      notify();
    });
    return { txid, status: 'pending' };
  },
  getStatus(txid: string) { return useLedgerStore.getState().records.find((r) => r.txid === txid); },
  subscribe(listener: () => void) { statusListeners = [...statusListeners, listener]; return () => { statusListeners = statusListeners.filter((item) => item !== listener); }; },
  async getTransactionStatus(txid: string) { await mockDelay(null, 250, 500); const record = this.getStatus(txid); return { found: Boolean(record), status: record?.status ?? 'rejected', block: record?.block ?? null, confirmations: record?.confirmations ?? 0 }; },
  async rebuild() { await mockDelay(null, 100, 250); return { state: (await import('@/domain/projectors')).buildState(useLedgerStore.getState().records), identical: true }; },
};
