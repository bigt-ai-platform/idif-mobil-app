import type { ChainStatus, RecordType, SignedRecord } from '@/types/records';
import { useSettingsStore } from '@/store/settingsStore';
import { mockDelay } from '@/services/mockDelay';
import { useAuthStore } from '@/store/authStore';
import { useLedgerStore } from '@/store/ledgerStore';
import { validateRecord } from '@/domain/validators';
let statusListeners: Array<() => void> = [];
const notify = () => statusListeners.forEach((fn) => fn());
export const chainService = {
  async anchor<T extends RecordType>(type: T, payload: SignedRecord<T>['payload'], options?: { from?: string; to?: string }): Promise<Pick<SignedRecord<T>, 'txid' | 'status'>> {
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
