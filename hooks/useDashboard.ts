import { useState, useEffect, useCallback, useMemo } from 'react';
import { homeService } from '@/services/homeService';
import { DashboardData } from '@/types/dashboard';
import { useSettingsStore } from '@/store/settingsStore';
import { useIdifState } from '@/hooks/useIdifState';
import { useAuthStore } from '@/store/authStore';
import { isBackendLive } from '@/services/backend/config';
import { syncBackendState } from '@/services/backend/sync';
export function useDashboard() {
  const [remoteData, setRemoteData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const simulateFailure = useSettingsStore(s => s.simulateFailure);
  const ledger = useIdifState();
  const activeDid = useAuthStore((s) => s.activeDid);
  const fetchDashboard = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      if (isBackendLive) await syncBackendState(activeDid).catch((error) => console.warn('backend sync failed', error));
      if (simulateFailure) throw new Error('Mock network failure.');
      setRemoteData(await homeService.getDashboard());
    }
    catch (err) { setError(err instanceof Error ? err : new Error('Failed to load')); }
    finally { setLoading(false); }
  }, [simulateFailure, activeDid]);
  useEffect(() => { void fetchDashboard(); }, [fetchDashboard]);
  const data = useMemo(() => {
    const base = remoteData;
    if (!base) return null;
    const involvedProjects = ledger.projects.filter((project) => project.ownerDid === activeDid || ledger.members.some((member) => member.groupId === project.groupId && member.did === activeDid));
    const projectIds = new Set(involvedProjects.map((project) => project.id));
    const campaigns = ledger.campaigns.filter((campaign) => projectIds.has(campaign.projectId));
    const confirmedRaised = campaigns.reduce((sum, campaign) => sum + campaign.raised, 0);
    const featured = involvedProjects[0];
    const notifications = ledger.rejectedRecords.filter((record) => record.from === activeDid || ledger.ipAssets.some((asset) => record.to === asset.ipId && asset.ownerDid === activeDid)).length;
    return { ...base, featuredProject: featured ? { id: featured.id, title: featured.title, description: base.featuredProject?.description ?? '', status: 'Protected' as const, lastEdited: base.featuredProject?.lastEdited ?? 'From ledger', activeCollaborators: ledger.members.filter((member) => member.groupId === featured.groupId).length, hash: base.featuredProject?.hash } : undefined, summary: { ...base.summary, publishedProjects: involvedProjects.length, activeCollaborators: ledger.members.filter((member) => involvedProjects.some((project) => project.groupId === member.groupId)).length, fundsRaised: confirmedRaised, ideas: ledger.ipAssets.filter((asset) => asset.ownerDid === activeDid || asset.authors.includes(activeDid)).length, openTasks: ledger.tasks.filter(t => (t.payload as { status: string }).status === 'open' && projectIds.has((t.payload as { projectId: string }).projectId)).length, campaigns: campaigns.length, investments: ledger.pledges.filter(p => p.from === activeDid && p.status === 'confirmed' && p.payload.settlementVerified).length, notifications } };
  }, [remoteData, ledger, activeDid]);
  return { data, loading, error, refresh: fetchDashboard };
}
