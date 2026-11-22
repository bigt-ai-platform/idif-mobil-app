import type { Project } from '@/types';
import type { ProjectedState } from '@/domain/projectors';
import type { SignedRecord } from '@/types/records';
export function toLegacyProjects(state: ProjectedState, records: SignedRecord[]): Project[] {
  return (state?.projects ?? []).map((project) => {
    const asset = state.ipAssets?.find((item) => item.ipId === project.ipId);
    const latest = [...(records ?? [])].reverse().find((r) => r.type === 'ip-register' && (r.payload as { ipId: string })?.ipId === project.ipId);
    const payload = latest?.payload as { license?: Project['license']; jurisdictions?: string[]; authors?: string[]; docHash?: string } | undefined;
    return {
      id: project.id ?? project.txid ?? `proj-${Math.random().toString(36).slice(2)}`,
      title: project.title ?? 'Untitled Project',
      description: '',
      status: asset ? 'published' : 'pending',
      hash: payload?.docHash ?? asset?.txid ?? '',
      txId: asset?.txid ?? project.txid ?? '',
      folderId: null,
      ownerId: project.ownerDid ?? '',
      collaborators: (state.members ?? []).filter((m) => m.groupId === project.groupId).map((m) => m.did),
      files: [],
      tags: [],
      createdAt: latest?.ts ?? '',
      publishedAt: asset ? latest?.ts ?? null : null,
      category: project.stage ?? 'General',
      isPublic: project.visibility === 'public',
      ipKind: (asset?.kind ?? 'copyright') as Project['ipKind'],
      license: payload?.license ?? 'proprietary',
      jurisdictions: payload?.jurisdictions ?? [],
      coAuthors: payload?.authors ?? [],
      versions: (asset?.versions ?? []).map((r) => ({ version: `v${(r.payload as { version?: number })?.version ?? 1}`, date: r.ts, fingerprint: (r.payload as { docHash: string })?.docHash ?? '', fileCount: 0 })),
      validated: Boolean(project.validated),
      milestonesReached: (state.milestones ?? []).filter((m) => m?.payload?.status === 'reached').length,
    };
  });
}
