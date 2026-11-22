/**
 * store/moderationStore.ts
 * Tracks user-submitted content reports and moderation actions (off-chain).
 * Chain records are never deleted; this store manages only local state.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type ReportReason =
  | 'spam'
  | 'harassment'
  | 'illegal'
  | 'stolen'
  | 'impersonation'
  | 'other';

export type ModerationStatus = 'submitted' | 'approved' | 'removed';

export interface ModerationRecord {
  id: string;
  targetId: string;         // content / profile / campaign id
  targetType: 'post' | 'profile' | 'campaign' | 'message';
  reason: ReportReason;
  details?: string;
  status: ModerationStatus;
  createdAt: number;
}

interface ModerationState {
  records: ModerationRecord[];
  addReport: (record: Omit<ModerationRecord, 'id' | 'createdAt' | 'status'>) => void;
  setStatus: (id: string, status: ModerationStatus) => void;
  isRemoved: (targetId: string) => boolean;
}

export const useModerationStore = create<ModerationState>()(
  persist(
    (set, get) => ({
      records: [],
      addReport: (record) =>
        set((s) => ({
          records: [
            ...s.records,
            {
              ...record,
              id: `mod-${Date.now()}-${Math.random().toString(36).slice(2)}`,
              status: 'submitted',
              createdAt: Date.now(),
            },
          ],
        })),
      setStatus: (id, status) =>
        set((s) => ({
          records: s.records.map((r) => (r.id === id ? { ...r, status } : r)),
        })),
      isRemoved: (targetId) =>
        get().records.some(
          (r) => r.targetId === targetId && r.status === 'removed',
        ),
    }),
    {
      name: 'idif-moderation',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
