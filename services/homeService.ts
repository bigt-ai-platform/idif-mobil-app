import { DashboardData } from '@/types/dashboard';
import { isBackendLive } from './backend/config';

const EMPTY_SUMMARY = {
  publishedProjects: 0,
  activeCollaborators: 0,
  fundsRaised: 0,
  ideas: 0,
  openTasks: 0,
  campaigns: 0,
  investments: 0,
  notifications: 0,
} as const;

export const homeService = {
  async getDashboard(): Promise<DashboardData> {
    if (isBackendLive) {
      // The dashboard counters and featured project are derived from the
      // backend projection cache in `useDashboard`; this is just the empty base
      // while that cache is being read.
      return { summary: { ...EMPTY_SUMMARY }, activity: [] };
    }

    return new Promise((resolve) => setTimeout(() => resolve({
      summary: { publishedProjects: 6, activeCollaborators: 14, fundsRaised: 84200, ideas: 3, openTasks: 8, campaigns: 2, investments: 4, notifications: 5 },
      featuredProject: { id: '1', title: 'AquaLoop prototype build', description: 'Atmospheric water harvester prototype with a desiccant wheel design.', status: 'Protected', lastEdited: 'Today, 10:42 AM', activeCollaborators: 4, hash: '0x74a984021fe3b8d910fbc288921a99042' },
      activity: [
        { id: '1', title: 'Timestamp verified: AquaLoop prototype', type: 'verified', timestamp: '12m ago', metadata: 'Block #19,482,910' },
        { id: '2', title: 'Collaborator invited: Elena Rostova', type: 'invited', timestamp: '1h ago', metadata: 'Lead AI Architect' },
        { id: '3', title: 'Funding milestone reached', type: 'funded', timestamp: '3h ago', metadata: '10,000 BIG contribution' },
      ],
    }), 500));
  },
};
