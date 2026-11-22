/**
 * store/aiActivityStore.ts
 * Persisted store recording what AI tools were proposed, approved, or discarded (last 50 entries).
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type AiActivityOutcome = 'proposed' | 'approved' | 'discarded';

export interface AiActivityEntry {
  id: string;
  tool: string;
  toolLabel: string;
  fields?: Record<string, any>;
  reason?: string;
  outcome: AiActivityOutcome;
  ts: string;
}

interface AiActivityState {
  entries: AiActivityEntry[];
  logActivity: (
    item: Omit<AiActivityEntry, 'id' | 'ts'>
  ) => string; // returns entry id
  updateOutcome: (id: string, outcome: AiActivityOutcome) => void;
  clearActivity: () => void;
}

export const useAiActivityStore = create<AiActivityState>()(
  persist(
    (set) => ({
      entries: [],

      logActivity: (item) => {
        const id = `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const newEntry: AiActivityEntry = {
          ...item,
          id,
          ts: new Date().toISOString(),
        };
        set((s) => ({
          entries: [newEntry, ...s.entries].slice(0, 50),
        }));
        return id;
      },

      updateOutcome: (id, outcome) =>
        set((s) => ({
          entries: s.entries.map((e) => (e.id === id ? { ...e, outcome } : e)),
        })),

      clearActivity: () => set({ entries: [] }),
    }),
    {
      name: 'idif-ai-activity',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
