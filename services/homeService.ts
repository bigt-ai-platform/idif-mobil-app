import { DashboardData } from '@/types/dashboard';

export const homeService = {
  async getDashboard(): Promise<DashboardData> {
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
