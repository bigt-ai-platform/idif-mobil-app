import type { User } from '@/types';

/** Current authenticated user — Neelesh Chaudhary, PRO tier */
export const currentUser: User = {
  id: 'usr_001',
  name: 'Neelesh Chaudhary',
  username: 'neelesh.pschentrix',
  email: 'neelesh@idif.io',
  avatarUrl: 'https://i.pravatar.cc/150?u=neelesh',
  bio: 'UI/UX Designer crafting digital experiences. Protecting my ideas on IDIF.',
  role: 'UI/UX Designer',
  tier: 'PRO',
  walletBalance: 2_840.50,
  joinedAt: '2025-03-15T00:00:00Z',
  projectCount: 12,
  collaboratorCount: 8,
};
