import type { Campaign, Supporter } from '@/types';

export const mockCampaigns: Campaign[] = [
  {
    id: 'camp_001',
    projectId: 'proj_001',
    title: 'Fund the Adaptive UI System v4',
    description:
      'Help us build the next generation of our design system — including motion guidelines, dark mode component variants, and a full icon library. Backers get early access and attribution.',
    goal: 15_000,
    raised: 11_250,
    backerCount: 87,
    status: 'active',
    startDate: '2026-09-01T00:00:00Z',
    endDate: '2026-10-31T00:00:00Z',
    coverImageUrl: 'https://picsum.photos/seed/camp001/800/400',
    perks: [
      {
        id: 'perk_001',
        title: 'Early Supporter',
        amount: 25,
        description: 'Name in the credits and early access to v4 beta.',
        backerCount: 52,
      },
      {
        id: 'perk_002',
        title: 'Design Partner',
        amount: 150,
        description: 'Everything above + 1 custom component built for you.',
        backerCount: 28,
      },
      {
        id: 'perk_003',
        title: 'Founding Sponsor',
        amount: 500,
        description: 'Logo placement + dedicated support for 6 months.',
        backerCount: 7,
      },
    ],
  },
  {
    id: 'camp_002',
    projectId: 'proj_002',
    title: 'DeFi Protocol Audit & Launch',
    description:
      'We need funds to commission a professional smart contract security audit before mainnet launch. Every dollar goes directly to security.',
    goal: 50_000,
    raised: 50_000,
    backerCount: 320,
    status: 'completed',
    startDate: '2026-06-01T00:00:00Z',
    endDate: '2026-08-01T00:00:00Z',
    coverImageUrl: 'https://picsum.photos/seed/camp002/800/400',
    perks: [
      {
        id: 'perk_004',
        title: 'Protocol Backer',
        amount: 50,
        description: 'Governance token allocation at TGE.',
        backerCount: 210,
      },
      {
        id: 'perk_005',
        title: 'Founding Node',
        amount: 1_000,
        description: 'Full node access + advisory role.',
        backerCount: 110,
      },
    ],
  },
  {
    id: 'camp_003',
    projectId: 'proj_003',
    title: 'Neuro-Adaptive Learning — Beta Access',
    description:
      'Back the development of our adaptive AI tutor. Beta testers wanted across all subject areas.',
    goal: 8_000,
    raised: 1_200,
    backerCount: 18,
    status: 'active',
    startDate: '2026-10-01T00:00:00Z',
    endDate: '2026-12-01T00:00:00Z',
    coverImageUrl: 'https://picsum.photos/seed/camp003/800/400',
    perks: [
      {
        id: 'perk_006',
        title: 'Beta Learner',
        amount: 30,
        description: '6-month free beta access.',
        backerCount: 18,
      },
    ],
  },
];

export const mockSupporters: Supporter[] = [
  {
    id: 'sup_001',
    name: 'Jordan Kessler',
    avatarUrl: 'https://i.pravatar.cc/150?u=jordan',
    amount: 150,
    perkId: 'perk_002',
    message: 'Amazing work! Really excited to see v4.',
    backedAt: '2026-09-15T12:00:00Z',
  },
  {
    id: 'sup_002',
    name: 'Sofia Reyes',
    avatarUrl: 'https://i.pravatar.cc/150?u=sofia',
    amount: 25,
    perkId: 'perk_001',
    message: 'Backed! Keep building.',
    backedAt: '2026-09-18T09:30:00Z',
  },
  {
    id: 'sup_003',
    name: 'Kwame Asante',
    avatarUrl: 'https://i.pravatar.cc/150?u=kwame',
    amount: 500,
    perkId: 'perk_003',
    message: 'Proud to sponsor this incredible project.',
    backedAt: '2026-09-20T15:45:00Z',
  },
];
