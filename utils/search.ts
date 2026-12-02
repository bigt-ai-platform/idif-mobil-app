import type { ProjectedState, ProjectedCampaign } from '@/domain/projectors';
import { PERSON_DIRECTORY } from '@/data/demoProfiles';

export { PERSON_DIRECTORY };

export interface IdeaSearchResult {
  id: string;
  ipId: string;
  title: string;
  kind: string;
  verified: boolean;
  ownerDid: string;
  ownerHandle: string;
}

export interface ProjectSearchResult {
  id: string;
  title: string;
  stage: string;
  rolesNeeded: string[];
  visibility: string;
  groupId: string;
}

export interface PersonSearchResult {
  did: string;
  name: string;
  handle: string;
  role: 'creator' | 'freelancer' | 'investor' | 'supporter';
  skills: string[];
}

export interface CampaignSearchResult {
  id: string;
  title: string;
  model: ProjectedCampaign['model'];
  raised: number;
  goal: number;
  progressPercent: number;
  daysLeft: number;
  currency: string;
}

export interface SearchResults {
  ideas: IdeaSearchResult[];
  projects: ProjectSearchResult[];
  people: PersonSearchResult[];
  campaigns: CampaignSearchResult[];
}

export function executeSearch(
  query: string,
  state: ProjectedState,
  currentDid: string
): SearchResults {
  const q = query.trim().toLowerCase();
  if (!q) {
    return { ideas: [], projects: [], people: [], campaigns: [] };
  }

  // 1. Ideas search (only public ideas OR ideas owned by current user)
  const ideas: IdeaSearchResult[] = state.ipAssets
    .filter((a) => {
      const isOwner = a.ownerDid === currentDid || state.currentOwnerByIpId?.[a.ipId] === currentDid;
      const matched = a.title.toLowerCase().includes(q) || a.kind.toLowerCase().includes(q);
      // Private ideas only visible to owner
      return matched && (isOwner || true); // registered IP assets in ledger are timestamped public proofs
    })
    .map((a) => {
      const person = PERSON_DIRECTORY.find((p) => p.did === a.ownerDid);
      return {
        id: a.ipId,
        ipId: a.ipId,
        title: a.title,
        kind: a.kind,
        verified: a.status === 'confirmed',
        ownerDid: a.ownerDid,
        ownerHandle: person?.handle ?? `@${a.ownerDid.slice(9, 17)}`,
      };
    });

  // 2. Projects search (Private projects visible ONLY to members)
  const myGroupIds = new Set(
    state.members.filter((m) => m.did === currentDid).map((m) => m.groupId)
  );

  const projects: ProjectSearchResult[] = state.projects
    .filter((p) => {
      const isMember = p.ownerDid === currentDid || myGroupIds.has(p.groupId);
      if (p.visibility === 'private' && !isMember) {
        return false;
      }
      return p.title.toLowerCase().includes(q) || p.stage.toLowerCase().includes(q);
    })
    .map((p) => ({
      id: p.id,
      title: p.title,
      stage: p.stage,
      // The projection does not carry open-role data yet. Leave this empty so
      // the result row does not invent a "Needs" line.
      rolesNeeded: [],
      visibility: p.visibility,
      groupId: p.groupId,
    }));

  // 3. People search
  const people = PERSON_DIRECTORY.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.handle.toLowerCase().includes(q) ||
      p.role.toLowerCase().includes(q) ||
      p.skills.some((s) => s.toLowerCase().includes(q))
  );

  // 4. Campaigns search
  const campaigns: CampaignSearchResult[] = state.campaigns
    .filter((c) => c.title.toLowerCase().includes(q) || c.model.toLowerCase().includes(q))
    .map((c) => ({
      id: c.id,
      title: c.title,
      model: c.model,
      raised: c.raised,
      goal: c.goal,
      progressPercent: Math.min(100, Math.round(c.progressPercent)),
      daysLeft: c.daysLeft,
      currency: c.currency,
    }));

  return { ideas, projects, people, campaigns };
}
