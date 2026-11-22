import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SignedRecord } from '@/types/records';
import { seedLedger } from '@/data/seedLedger';
interface LedgerState { records: SignedRecord[]; append: (record: SignedRecord) => void; update: (txid: string, patch: Partial<SignedRecord>) => void; replace: (records: SignedRecord[]) => void; }
export const useLedgerStore = create<LedgerState>()(persist((set) => ({
  records: seedLedger,
  append: (record) => set((s) => ({ records: [...s.records, record] })),
  update: (txid, patch) => set((s) => ({ records: s.records.map((r) => r.txid === txid ? { ...r, ...patch } as SignedRecord : r) })),
  replace: (records) => set({ records }),
}), { name: 'idif-record-ledger', storage: createJSONStorage(() => AsyncStorage), version: 1 }));
