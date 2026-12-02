/**
 * services/matchingService.ts
 * Mock matching service — 500-1200 ms delay + simulateFailure toggle.
 * Returns people, projects, or campaigns ranked by scoreMatch.
 * Never returns: hidden profiles, private projects/ideas, own items, existing members.
 */

import { useSettingsStore } from '@/store/settingsStore';
import { useLedgerStore } from '@/store/ledgerStore';
import { useAuthStore } from '@/store/authStore';
import { buildState } from '@/domain/projectors';
import { PERSON_DIRECTORY } from '@/utils/search';
import {
  scorePersonMatch,
  scoreCampaignMatch,
  scoreProjectMatch,
  type MatchReason,
} from '@/utils/matching';
import type { PersonSearchResult, CampaignSearchResult, ProjectSearchResult } from '@/utils/search';

export interface PersonMatch {
  kind: 'person';
  did: string;
  name: string;
  handle: string;
  role: PersonSearchResult['role'];
  skills: string[];
  score: number;
  reasons: MatchReason[];
}

export interface CampaignMatch {
  kind: 'campaign';
  id: string;
  title: string;
  model: string;
  raised: number;
  goal: number;
  progressPercent: number;
  daysLeft: number;
  currency: string;
  score: number;
  reasons: MatchReason[];
}

export interface ProjectMatch {
  kind: 'project';
  id: string;
  title: string;
  stage: string;
  rolesNeeded: string[];
  score: number;
  reasons: MatchReason[];
}

export type MatchResult = PersonMatch | CampaignMatch | ProjectMatch;

export interface RecommendOptions {
  /** Persona DID */
  persona: string;
  /** Which matching mode to run */
  kind: 'creator' | 'freelancer' | 'investor' | 'supporter';
  /** IDs already hidden via "Not interested" */
  hiddenIds?: string[];
  /** Project ID to narrow creator matching to a single project */
  projectId?: string;
}

export interface RecommendResult {
  matches: MatchResult[];
  totalCount: number;
}

// ── Hidden profile DIDs (personas who set showInPeople = false) ───────────────
const HIDDEN_PROFILE_DIDS = new Set<string>(); // In prod: read from a ledger record

export const matchingService = {
  async recommend(opts: RecommendOptions): Promise<RecommendResult> {
    const simulateFailure = useSettingsStore.getState().simulateFailure;
    const delay = 500 + Math.floor(Math.random() * 700);
    await new Promise((r) => setTimeout(r, delay));

    if (simulateFailure) {
      throw new Error('matching.serviceError');
    }

    const records = useLedgerStore.getState().records;
    const state = buildState(records);
    const selfDid = opts.persona;
    const hidden = new Set(opts.hiddenIds ?? []);

    // Members the persona is already part of
    const myGroupIds = new Set(
      state.members.filter((m) => m.did === selfDid).map((m) => m.groupId)
    );
    // DIDs already in same projects
    const alreadyConnectedDids = new Set(
      state.members
        .filter((m) => myGroupIds.has(m.groupId) && m.did !== selfDid)
        .map((m) => m.did)
    );

    const matches: MatchResult[] = [];

    if (opts.kind === 'creator') {
      // People: freelancers and collaborators matching open projects
      const myProjects = state.projects.filter(
        (p) => p.ownerDid === selfDid && (!opts.projectId || p.id === opts.projectId)
      );

      const candidates = PERSON_DIRECTORY.filter(
        (p) =>
          p.did !== selfDid &&
          !hidden.has(p.did) &&
          !HIDDEN_PROFILE_DIDS.has(p.did) &&
          !alreadyConnectedDids.has(p.did) &&
          (p.role === 'freelancer' || p.role === 'creator')
      );

      if (myProjects.length > 0) {
        for (const candidate of candidates) {
          const { score, reasons } = scorePersonMatch(selfDid, candidate);
          if (score > 0.1) {
            matches.push({
              kind: 'person',
              did: candidate.did,
              name: candidate.name,
              handle: candidate.handle,
              role: candidate.role,
              skills: candidate.skills.slice(0, 3),
              score,
              reasons,
            });
          }
        }
      }
    } else if (opts.kind === 'freelancer') {
      // Projects: open projects matching freelancer skills
      const openProjects: ProjectSearchResult[] = state.projects
        .filter(
          (p) =>
            p.visibility !== 'private' &&
            p.ownerDid !== selfDid &&
            !myGroupIds.has(p.groupId) &&
            !hidden.has(p.id)
        )
        .map((p) => ({
          id: p.id,
          title: p.title,
          stage: p.stage,
          // No open-role data is projected yet; do not fabricate requirements.
          rolesNeeded: [],
          visibility: p.visibility,
          groupId: p.groupId,
        }));

      for (const project of openProjects) {
        const { score, reasons } = scoreProjectMatch(selfDid, project);
        matches.push({
          kind: 'project',
          id: project.id,
          title: project.title,
          stage: project.stage,
          rolesNeeded: project.rolesNeeded,
          score,
          reasons,
        });
      }
    } else {
      // investor / supporter: open campaigns matching interests
      const openCampaigns: CampaignSearchResult[] = state.campaigns
        .filter(
          (c) =>
            c.status === 'open' &&
            c.creatorDid !== selfDid &&
            !hidden.has(c.id)
        )
        .map((c) => ({
          id: c.id,
          title: c.title,
          model: c.model,
          raised: c.raised,
          goal: c.goal,
          progressPercent: c.progressPercent,
          daysLeft: c.daysLeft,
          currency: c.currency,
        }));

      for (const campaign of openCampaigns) {
        const { score, reasons } = scoreCampaignMatch(selfDid, campaign);
        matches.push({
          kind: 'campaign',
          ...campaign,
          score,
          reasons,
        });
      }
    }

    // Sort by score desc
    matches.sort((a, b) => b.score - a.score);

    return { matches, totalCount: matches.length };
  },
};
