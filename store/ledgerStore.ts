import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SignedRecord } from '@/types/records';
import { seedLedger } from '@/data/seedLedger';
import { isBackendLive } from '@/constants/config';

export type SyncState = 'idle' | 'syncing' | 'ready' | 'error';

interface LedgerState {
  records: SignedRecord[];
  syncState: SyncState;
  syncError: string | null;
  append: (record: SignedRecord) => void;
  update: (txid: string, patch: Partial<SignedRecord>) => void;
  replace: (records: SignedRecord[]) => void;
  setSyncState: (state: SyncState, error?: string | null) => void;
}
export const useLedgerStore = create<LedgerState>()(persist((set) => ({
  records: isBackendLive ? [] : seedLedger,
  syncState: 'idle',
  syncError: null,
  append: (record) => set((s) => ({ records: [...s.records, record] })),
  update: (txid, patch) => set((s) => ({ records: s.records.map((r) => r.txid === txid ? { ...r, ...patch } as SignedRecord : r) })),
  replace: (records) => set({ records }),
  setSyncState: (syncState, syncError = null) => set({ syncState, syncError }),
}), { name: 'idif-record-ledger', storage: createJSONStorage(() => AsyncStorage), version: 1, partialize: (state) => ({ records: state.records }) }));
