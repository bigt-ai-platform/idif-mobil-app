import type { PersonSearchResult } from '@/utils/search';

/**
 * Demo-only people fixtures. Kept under `data/` so production source scans can
 * distinguish them from live code paths. Screens must not select one of these
 * identities when the backend is live.
 */
export const PERSON_DIRECTORY: PersonSearchResult[] = [
  { did: 'did:idif:ada-okoye', name: 'Dr. Ada Okoye', handle: '@ada', role: 'creator', skills: ['Fluid Dynamics', 'Thermodynamics', 'IP Law'] },
  { did: 'did:idif:ben-iro', name: 'Ben Iro', handle: '@ben', role: 'freelancer', skills: ['CAD Modelling', 'SolidWorks', 'Prototyping'] },
  { did: 'did:idif:talia-osei', name: 'Talia Osei', handle: '@talia', role: 'investor', skills: ['CleanTech Seed', 'Term Sheets', 'Due Diligence'] },
  { did: 'did:idif:nimbusworks', name: 'NimbusWorks GmbH', handle: '@nimbus', role: 'supporter', skills: ['Precision Manufacturing', 'ISO 9001', 'Logistics'] },
  { did: 'did:idif:neelesh-chaudhary', name: 'Neelesh Chaudhary', handle: '@neelesh', role: 'creator', skills: ['Solar Photovoltaics', 'Grid Integration'] },
  { did: 'did:idif:priya-sharma', name: 'Priya Sharma', handle: '@priya', role: 'creator', skills: ['Tidal Hydrodynamics', 'Embedded C++'] },
  { did: 'did:idif:kai-western', name: 'Kai Western', handle: '@kai', role: 'investor', skills: ['DeepTech Series A', 'Angel Syndicate'] },
];

/** Default persona for mock/developer builds only. */
export const DEFAULT_DEMO_PERSONA = {
  did: 'did:idif:neelesh-chaudhary',
  name: 'Neelesh Chaudhary',
} as const;

export const PERSONA_INTERESTS: Record<string, string[]> = {
  'did:idif:ada-okoye': ['water', 'climate', 'cleantech', 'fluid'],
  'did:idif:ben-iro': ['manufacturing', 'cad', 'hardware', 'prototyping'],
  'did:idif:talia-osei': ['cleantech', 'seed', 'fintech', 'sustainability'],
  'did:idif:nimbusworks': ['precision', 'manufacturing', 'logistics', 'iso'],
  'did:idif:neelesh-chaudhary': ['solar', 'climate', 'cleantech', 'grid'],
  'did:idif:priya-sharma': ['tidal', 'hydrodynamics', 'embedded', 'climate'],
  'did:idif:kai-western': ['deeptech', 'series-a', 'syndicate', 'seed'],
};

export const PERSONA_SKILLS: Record<string, string[]> = {
  'did:idif:ada-okoye': ['Fluid Dynamics', 'Thermodynamics', 'IP Law'],
  'did:idif:ben-iro': ['CAD Modelling', 'SolidWorks', 'Prototyping'],
  'did:idif:talia-osei': ['CleanTech Seed', 'Term Sheets', 'Due Diligence'],
  'did:idif:nimbusworks': ['Precision Manufacturing', 'ISO 9001', 'Logistics'],
  'did:idif:neelesh-chaudhary': ['Solar Photovoltaics', 'Grid Integration'],
  'did:idif:priya-sharma': ['Tidal Hydrodynamics', 'Embedded C++'],
  'did:idif:kai-western': ['DeepTech Series A', 'Angel Syndicate'],
};

/** Activity weights: personas with recent activity are ranked higher. */
export const ACTIVITY_WEIGHT: Record<string, number> = {
  'did:idif:ada-okoye': 0.9,
  'did:idif:neelesh-chaudhary': 1.0,
  'did:idif:ben-iro': 0.8,
  'did:idif:priya-sharma': 0.7,
  'did:idif:talia-osei': 0.6,
  'did:idif:nimbusworks': 0.5,
  'did:idif:kai-western': 0.5,
};

export const PERSONA_ROLES: Record<string, PersonSearchResult['role']> = {
  'did:idif:ada-okoye': 'creator',
  'did:idif:ben-iro': 'freelancer',
  'did:idif:talia-osei': 'investor',
  'did:idif:nimbusworks': 'supporter',
  'did:idif:neelesh-chaudhary': 'creator',
  'did:idif:priya-sharma': 'creator',
  'did:idif:kai-western': 'investor',
};
