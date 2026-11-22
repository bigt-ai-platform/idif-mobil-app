import { useMemo } from 'react';
import { useLedgerStore } from '@/store/ledgerStore';
import { buildState } from '@/domain/projectors';
import { toLegacyProjects } from '@/domain/projectAdapter';
export function useProject(id: string) {
  const records = useLedgerStore((s) => s.records);
  const project = useMemo(() => toLegacyProjects(buildState(records), records).find((p) => p.id === id) ?? null, [id, records]);
  return { project, loading: false, error: project ? null : 'Project not found.' };
}
