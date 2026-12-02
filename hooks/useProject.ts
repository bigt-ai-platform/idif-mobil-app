import { useEffect, useMemo, useRef } from 'react';
import { useLedgerStore } from '@/store/ledgerStore';
import { buildState } from '@/domain/projectors';
import { toLegacyProjects } from '@/domain/projectAdapter';
import { isBackendLive } from '@/services/backend/config';
import { syncBackendState } from '@/services/backend/sync';

export function useProject(id: string) {
  const records = useLedgerStore((s) => s.records);
  const project = useMemo(
    () => toLegacyProjects(buildState(records), records).find((p) => p.id === id) ?? null,
    [id, records],
  );
  const fetchedFor = useRef<string | null>(null);

  useEffect(() => {
    // Cold links (deep link / notification) can land before the cache holds
    // this project; fetch once in the background.
    if (!isBackendLive || project || fetchedFor.current === id) return;
    fetchedFor.current = id;
    void syncBackendState().catch((error) => console.warn('backend sync failed', error));
  }, [id, project]);

  return { project, loading: false, error: project ? null : 'Project not found.' };
}
