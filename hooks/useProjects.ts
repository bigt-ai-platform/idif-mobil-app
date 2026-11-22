import { useState, useCallback, useMemo } from 'react';
import { useDebounce } from './useDebounce';
import { useProjectsStore } from '@/store/projectsStore';
import { useLedgerStore } from '@/store/ledgerStore';
import { buildState } from '@/domain/projectors';
import { toLegacyProjects } from '@/domain/projectAdapter';
export type ProjectFilter = 'all' | 'published' | 'draft' | 'pending';
export function useProjects() {
  const { filterTab, setFilterTab, searchQuery, setSearchQuery } = useProjectsStore();
  const records = useLedgerStore((s) => s.records);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const debouncedSearch = useDebounce(searchQuery, 300);
  const projects = useMemo(() => toLegacyProjects(buildState(records), records), [records]);
  const fetchProjects = useCallback(async () => { setLoading(true); await Promise.resolve(); setLoading(false); }, []);
  const refresh = useCallback(async () => { setRefreshing(true); await Promise.resolve(); setRefreshing(false); }, []);
  const filtered = useMemo(() => {
    let list = [...projects];
    if (filterTab !== 'all') list = list.filter((p) => p.status === filterTab);
    if (debouncedSearch.trim()) {
      const q = debouncedSearch.toLowerCase();
      list = list.filter((p) =>
        (p?.title ?? '').toLowerCase().includes(q) ||
        (p?.category ?? '').toLowerCase().includes(q) ||
        (p?.description ?? '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [projects, filterTab, debouncedSearch]);
  const counts = useMemo(() => ({ all: projects.length, published: projects.filter((p) => p.status === 'published').length, draft: 0, pending: projects.filter((p) => p.status === 'pending').length }), [projects]);
  return { projects: filtered, counts, loading, error: null as string | null, refreshing, filterTab, searchQuery, setFilterTab, setSearchQuery, fetchProjects, refresh };
}
