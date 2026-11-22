/**
 * utils/matching.ts
 * scoreMatch: computes a 0-1 fit score and human-readable reasons.
 * Weights: skill overlap 0.5, interests/category 0.25, role fit 0.15, recency 0.1
 * No React imports — pure TS, usable in tests and workers.
 */

import type { PersonSearchResult, CampaignSearchResult, ProjectSearchResult } from './search';

export interface MatchReason {
  /** i18n key e.g. "matching.reasonSkills" */
  key: string;
  /** Interpolation args for the key */
  args?: Record<string, string | number>;
}

export interface MatchScore {
  score: number; // 0-1
  reasons: MatchReason[];
}

// ── Persona skills / interests fixture ───────────────────────────────────────
const PERSONA_INTERESTS: Record<string, string[]> = {
  'did:idif:ada-okoye':          ['water', 'climate', 'cleantech', 'fluid'],
  'did:idif:ben-iro':            ['manufacturing', 'cad', 'hardware', 'prototyping'],
  'did:idif:talia-osei':         ['cleantech', 'seed', 'fintech', 'sustainability'],
  'did:idif:nimbusworks':        ['precision', 'manufacturing', 'logistics', 'iso'],
  'did:idif:neelesh-chaudhary':  ['solar', 'climate', 'cleantech', 'grid'],
  'did:idif:priya-sharma':       ['tidal', 'hydrodynamics', 'embedded', 'climate'],
  'did:idif:kai-western':        ['deeptech', 'series-a', 'syndicate', 'seed'],
};

const PERSONA_SKILLS: Record<string, string[]> = {
  'did:idif:ada-okoye':          ['Fluid Dynamics', 'Thermodynamics', 'IP Law'],
  'did:idif:ben-iro':            ['CAD Modelling', 'SolidWorks', 'Prototyping'],
  'did:idif:talia-osei':         ['CleanTech Seed', 'Term Sheets', 'Due Diligence'],
  'did:idif:nimbusworks':        ['Precision Manufacturing', 'ISO 9001', 'Logistics'],
  'did:idif:neelesh-chaudhary':  ['Solar Photovoltaics', 'Grid Integration'],
  'did:idif:priya-sharma':       ['Tidal Hydrodynamics', 'Embedded C++'],
  'did:idif:kai-western':        ['DeepTech Series A', 'Angel Syndicate'],
};

// Activity weights: personas with recent activity are ranked higher
const ACTIVITY_WEIGHT: Record<string, number> = {
  'did:idif:ada-okoye':          0.9,
  'did:idif:neelesh-chaudhary':  1.0,
  'did:idif:ben-iro':            0.8,
  'did:idif:priya-sharma':       0.7,
  'did:idif:talia-osei':         0.6,
  'did:idif:nimbusworks':        0.5,
  'did:idif:kai-western':        0.5,
};

function overlap(a: string[], b: string[]): number {
  if (!a.length || !b.length) return 0;
  const al = a.map((s) => s.toLowerCase());
  const bl = b.map((s) => s.toLowerCase());
  const matches = al.filter((s) => bl.some((t) => t.includes(s) || s.includes(t)));
  return matches.length / Math.max(a.length, b.length);
}

// ── Score a person candidate against the subject persona ─────────────────────
export function scorePersonMatch(
  subjectDid: string,
  candidate: PersonSearchResult,
): MatchScore {
  const subjectSkills = PERSONA_SKILLS[subjectDid] ?? [];
  const subjectInterests = PERSONA_INTERESTS[subjectDid] ?? [];
  const candSkills = candidate.skills;
  const candInterests = PERSONA_INTERESTS[candidate.did] ?? [];

  const skillOverlap = overlap(subjectSkills, candSkills);
  const interestOverlap = overlap(subjectInterests, candInterests);
  const activity = ACTIVITY_WEIGHT[candidate.did] ?? 0.5;

  // Role fit: complementary roles score 1.0
  const subjectRole = Object.values({
    'did:idif:ada-okoye': 'creator',
    'did:idif:ben-iro': 'freelancer',
    'did:idif:talia-osei': 'investor',
    'did:idif:nimbusworks': 'supporter',
    'did:idif:neelesh-chaudhary': 'creator',
    'did:idif:priya-sharma': 'creator',
    'did:idif:kai-western': 'investor',
  } as Record<string, string>)[0] ?? 'creator';
  const COMPLEMENTARY: Record<string, string[]> = {
    creator: ['freelancer', 'investor', 'supporter'],
    freelancer: ['creator'],
    investor: ['creator'],
    supporter: ['creator'],
  };
  const roleKey = (Object.entries({
    'did:idif:ada-okoye': 'creator',
    'did:idif:ben-iro': 'freelancer',
    'did:idif:talia-osei': 'investor',
    'did:idif:nimbusworks': 'supporter',
    'did:idif:neelesh-chaudhary': 'creator',
    'did:idif:priya-sharma': 'creator',
    'did:idif:kai-western': 'investor',
  }).find(([did]) => did === subjectDid) ?? ['', 'creator'])[1] as string;

  const roleFit = (COMPLEMENTARY[roleKey] ?? []).includes(candidate.role) ? 1.0 : 0.2;

  const score =
    skillOverlap * 0.5 +
    interestOverlap * 0.25 +
    roleFit * 0.15 +
    activity * 0.1;

  const reasons: MatchReason[] = [];

  const matchedSkills = (PERSONA_SKILLS[subjectDid] ?? []).filter((s) =>
    candSkills.some((cs) => cs.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(cs.toLowerCase()))
  );
  if (matchedSkills.length > 0) {
    reasons.push({
      key: 'matching.reasonSkills',
      args: { count: matchedSkills.length, total: Math.max(subjectSkills.length, candSkills.length) },
    });
  }

  const matchedInterests = subjectInterests.filter((i) =>
    candInterests.some((ci) => ci.includes(i) || i.includes(ci))
  );
  if (matchedInterests.length > 0) {
    reasons.push({
      key: 'matching.reasonInterests',
      args: { area: matchedInterests.slice(0, 2).join(' & ') },
    });
  }

  if (activity >= 0.8) {
    reasons.push({ key: 'matching.reasonActiveThisWeek' });
  }

  return { score: Math.min(1, Math.max(0, score)), reasons };
}

// ── Score a campaign against an investor/supporter ────────────────────────────
export function scoreCampaignMatch(
  subjectDid: string,
  campaign: CampaignSearchResult & { category?: string },
): MatchScore {
  const subjectInterests = PERSONA_INTERESTS[subjectDid] ?? [];
  const title = campaign.title.toLowerCase();
  const catLower = (campaign.category ?? '').toLowerCase();

  const interestHits = subjectInterests.filter(
    (i) => title.includes(i) || catLower.includes(i)
  );
  const interestScore = interestHits.length / Math.max(subjectInterests.length, 1);

  // Urgency: campaigns ending soon rank higher
  const urgency = campaign.daysLeft > 0 ? Math.max(0, 1 - campaign.daysLeft / 90) : 0;

  const score = interestScore * 0.7 + urgency * 0.3;

  const reasons: MatchReason[] = [];
  if (interestHits.length > 0) {
    reasons.push({
      key: 'matching.reasonCampaignInterests',
      args: { area: interestHits.slice(0, 2).join(' & ') },
    });
  }
  if (campaign.daysLeft > 0 && campaign.daysLeft <= 10) {
    reasons.push({ key: 'matching.reasonEndingSoon', args: { days: campaign.daysLeft } });
  }

  return { score: Math.min(1, Math.max(0, score)), reasons };
}

// ── Score a project against a freelancer ─────────────────────────────────────
export function scoreProjectMatch(
  subjectDid: string,
  project: ProjectSearchResult,
): MatchScore {
  const subjectSkills = PERSONA_SKILLS[subjectDid] ?? [];
  const neededRoles = project.rolesNeeded.map((r) => r.toLowerCase());

  const skillHits = subjectSkills.filter((s) =>
    neededRoles.some((r) => r.includes(s.toLowerCase()) || s.toLowerCase().includes(r))
  );
  const score = (skillHits.length / Math.max(subjectSkills.length, 1)) * 0.75 + 0.25;

  const reasons: MatchReason[] = [];
  if (skillHits.length > 0) {
    reasons.push({
      key: 'matching.reasonProjectSkills',
      args: { count: skillHits.length },
    });
  }
  reasons.push({ key: 'matching.reasonOpenProject' });

  return { score: Math.min(1, Math.max(0, score)), reasons };
}

export interface MatchEntity {
  did?: string;
  skills?: string[];
  interests?: string[];
  role?: string;
  recency?: number;
  activity?: number;
  category?: string;
}

/**
 * Universal scoreMatch function: computes a 0-1 fit score and reasons.
 * Weights: skill overlap 0.5, interests/category overlap 0.25, role fit 0.15, recency/activity 0.1
 */
export function scoreMatch(
  subject: string | MatchEntity,
  candidate: any
): MatchScore {
  const subjectDid = typeof subject === 'string' ? subject : subject.did ?? '';
  
  // If candidate is a search result type
  if (candidate && 'rolesNeeded' in candidate) {
    return scoreProjectMatch(subjectDid, candidate);
  }
  if (candidate && ('goal' in candidate || 'model' in candidate)) {
    return scoreCampaignMatch(subjectDid, candidate);
  }
  if (candidate && ('skills' in candidate || 'role' in candidate)) {
    if (typeof subject === 'string') {
      return scorePersonMatch(subject, candidate);
    }
  }

  // Generic scoring from entity attributes
  const subSkills = typeof subject === 'string' ? (PERSONA_SKILLS[subject] ?? []) : (subject.skills ?? []);
  const subInterests = typeof subject === 'string' ? (PERSONA_INTERESTS[subject] ?? []) : (subject.interests ?? []);
  const candSkills: string[] = candidate?.skills ?? [];
  const candInterests: string[] = candidate?.interests ?? (candidate?.category ? [candidate.category] : []);
  
  const skillScore = overlap(subSkills, candSkills);
  const interestScore = overlap(subInterests, candInterests);
  
  const subRole = typeof subject === 'string' ? 'creator' : (subject.role ?? 'creator');
  const candRole = candidate?.role ?? 'creator';
  const roleScore = subRole !== candRole ? 1.0 : 0.4;
  const recencyScore = candidate?.recency ?? candidate?.activity ?? 0.5;

  const score =
    skillScore * 0.5 +
    interestScore * 0.25 +
    roleScore * 0.15 +
    recencyScore * 0.1;

  const reasons: MatchReason[] = [];
  if (skillScore > 0) {
    reasons.push({ key: 'matching.reasonSkills', args: { count: Math.round(skillScore * Math.max(subSkills.length, 1)), total: subSkills.length } });
  }
  if (interestScore > 0 && candInterests.length > 0) {
    reasons.push({ key: 'matching.reasonInterests', args: { area: candInterests.slice(0, 2).join(' & ') } });
  }
  if (recencyScore >= 0.7) {
    reasons.push({ key: 'matching.reasonActiveThisWeek' });
  }

  return {
    score: Math.min(1, Math.max(0, score)),
    reasons,
  };
}
