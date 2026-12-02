import { DashboardData } from '@/types/dashboard';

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
    // The dashboard counters and featured project are derived from the
    // backend projection cache in `useDashboard`; this is the empty base while
    // that cache is being read. Do not seed fake projects or activity here.
    return { summary: { ...EMPTY_SUMMARY }, activity: [] };
  },
};
