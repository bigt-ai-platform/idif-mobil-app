/**
 * hooks/useIdifState.ts
 * Stable projection hook with memoized reference caching and selector support.
 * Prevents unnecessary re-renders of consuming components when unrelated state changes.
 */

import { useMemo } from 'react';
import { useLedgerStore } from '@/store/ledgerStore';
import { buildState, type ProjectedState } from '@/domain/projectors';

let lastRecordsRef: any = null;
let lastProjectedState: ProjectedState | null = null;

export function getCachedProjectedState(records: any[]): ProjectedState {
  if (lastProjectedState && lastRecordsRef === records) {
    return lastProjectedState;
  }
  lastRecordsRef = records;
  lastProjectedState = buildState(records);
  return lastProjectedState;
}

export function useIdifState<T = ProjectedState>(
  selector?: (state: ProjectedState) => T
): T {
  const records = useLedgerStore((s) => s.records);
  const state = useMemo(() => getCachedProjectedState(records), [records]);

  return useMemo(() => {
    return selector ? selector(state) : (state as unknown as T);
  }, [state, selector]);
}
