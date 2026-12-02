import { useState, useCallback, useMemo } from 'react';
import { useDebounce } from './useDebounce';
import { useProjectsStore } from '@/store/projectsStore';
import { useLedgerStore } from '@/store/ledgerStore';
import { buildState } from '@/domain/projectors';
import { toLegacyProjects } from '@/domain/projectAdapter';
import { isBackendLive } from '@/services/backend/config';
import { syncBackendState } from '@/services/backend/sync';
import { useAuthStore } from '@/store/authStore';
export type ProjectFilter = 'all' | 'published' | 'draft' | 'pending';
export function useProjects() {
  const { filterTab, setFilterTab, searchQuery, setSearchQuery } = useProjectsStore();
  const records = useLedgerStore((s) => s.records);
  const activeDid = useAuthStore((s) => s.activeDid);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const debouncedSearch = useDebounce(searchQuery, 300);
  const projects = useMemo(() => {
    const all = toLegacyProjects(buildState(records), records);
    // Live mode caches every public project for discovery; "My Projects" only
    // lists the signed-in DID's own or joined workspaces.
    if (!isBackendLive) return all;
    return all.filter(
      (project) => project.ownerId === activeDid || project.collaborators.includes(activeDid),
    );
  }, [records, activeDid]);
  const fetchProjects = useCallback(async () => {
    setLoading(true);
    if (isBackendLive) await syncBackendState().catch((error) => console.warn('backend sync failed', error));
    setLoading(false);
  }, []);
  const refresh = useCallback(async () => {
    setRefreshing(true);
    if (isBackendLive) await syncBackendState().catch((error) => console.warn('backend sync failed', error));
    setRefreshing(false);
  }, []);
  const filtered = useMemo(() => {
    let list = [...projects];
    if (filterTab !== 'all') list = list.filter((p) => p.status === filterTab);
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase();
      list = list.filter((p) =>
        (p?.title ?? '').toLowerCase().includes(q) ||
        (p?.category ?? '').toLowerCase().includes(q) ||
        (p?.description ?? '').toLowerCase().includes(q) ||
        (p?.hash ?? '').toLowerCase().includes(q) ||
        (p?.tags ?? []).some((tag) => tag.toLowerCase().includes(q))
      );
    }
    return list;
  }, [projects, filterTab, debouncedSearch]);
  const counts = useMemo(() => ({ all: projects.length, published: projects.filter((p) => p.status === 'published').length, draft: 0, pending: projects.filter((p) => p.status === 'pending').length }), [projects]);
  return { projects: filtered, counts, loading, error: null as string | null, refreshing, filterTab, searchQuery, setFilterTab, setSearchQuery, fetchProjects, refresh };
}
