/**
 * store/moderationStore.ts
 * Tracks user-submitted content reports and moderation actions (off-chain).
 * Chain records are never deleted; this store manages only local state.
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { isBackendLive } from '@/services/backend/config';
import { submitContentReport } from '@/services/backend/api';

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
  addReport: (
    record: Omit<ModerationRecord, 'id' | 'createdAt' | 'status'>,
  ) => Promise<ModerationRecord>;
  setStatus: (id: string, status: ModerationStatus) => void;
  isRemoved: (targetId: string) => boolean;
}

export const useModerationStore = create<ModerationState>()(
  persist(
    (set, get) => ({
      records: [],
      addReport: async (record) => {
        const saved: ModerationRecord = {
          ...record,
          id: `mod-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          status: 'submitted',
          createdAt: Date.now(),
        };
        if (isBackendLive) {
          // Reporting is a Play policy requirement: do not claim success unless
          // the operator queue actually received the report.
          await submitContentReport({
            targetId: record.targetId,
            targetType: record.targetType,
            reason: record.reason,
            details: record.details,
          });
        }
        set((s) => ({ records: [...s.records, saved] }));
        return saved;
      },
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
