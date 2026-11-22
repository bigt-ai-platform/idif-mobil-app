export interface DashboardSummary {
  publishedProjects: number;
  activeCollaborators: number;
  fundsRaised: number;
  ideas: number;
  openTasks: number;
  campaigns: number;
  investments: number;
  notifications: number;
}

export type ActivityType = 'verified' | 'invited' | 'funded' | 'payment' | 'pending';

export interface ActivityItem {
  id: string;
  title: string;
  type: ActivityType;
  timestamp: string;
  metadata?: string;
}

export interface FeaturedProject {
  id: string;
  title: string;
  description: string;
  status: 'Draft' | 'Published' | 'Protected';
  lastEdited: string;
  activeCollaborators: number;
  hash?: string;
  project?: import('@/types').Project;
}

export interface DashboardData {
  summary: DashboardSummary;
  featuredProject?: FeaturedProject;
  activity: ActivityItem[];
}
