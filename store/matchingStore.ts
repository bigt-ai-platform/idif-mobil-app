/**
 * store/matchingStore.ts
 * Persisted: "Not interested" hidden IDs and AI activity log (last 50 entries).
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type AiActivityOutcome = 'proposed' | 'approved' | 'discarded';

export interface AiActivityEntry {
  id: string;
  tool: string;
  toolLabel: string;
  outcome: AiActivityOutcome;
  ts: string;
  fields?: Record<string, string>;
}

interface MatchingState {
  /** IDs of items the user marked "Not interested" */
  hiddenIds: string[];
  /** AI activity log, capped at 50 */
  aiActivity: AiActivityEntry[];
  hide: (id: string) => void;
  unhide: (id: string) => void;
  logAiActivity: (entry: Omit<AiActivityEntry, 'id' | 'ts'>) => void;
  clearAiActivity: () => void;
}

export const useMatchingStore = create<MatchingState>()(
  persist(
    (set) => ({
      hiddenIds: [],
      aiActivity: [],

      hide: (id) =>
        set((s) => ({
          hiddenIds: s.hiddenIds.includes(id) ? s.hiddenIds : [...s.hiddenIds, id],
        })),

      unhide: (id) =>
        set((s) => ({ hiddenIds: s.hiddenIds.filter((h) => h !== id) })),

      logAiActivity: (entry) =>
        set((s) => {
          const newEntry: AiActivityEntry = {
            ...entry,
            id: `ai-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            ts: new Date().toISOString(),
          };
          return {
            aiActivity: [newEntry, ...s.aiActivity].slice(0, 50),
          };
        }),

      clearAiActivity: () => set({ aiActivity: [] }),
    }),
    {
      name: 'idif-matching-store',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
