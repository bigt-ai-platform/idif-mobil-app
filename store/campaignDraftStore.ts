import { create } from 'zustand';

interface CampaignDraftState {
  story: string;
  title: string;
  goal: string;
  milestones: string[];
  setStory: (story: string) => void;
  setTitle: (title: string) => void;
  setGoal: (goal: string) => void;
  setMilestones: (milestones: string[]) => void;
  clearDraft: () => void;
}

export const useCampaignDraftStore = create<CampaignDraftState>()((set) => ({
  story: '',
  title: '',
  goal: '',
  milestones: [],
  setStory: (story) => set({ story }),
  setTitle: (title) => set({ title }),
  setGoal: (goal) => set({ goal }),
  setMilestones: (milestones) => set({ milestones }),
  clearDraft: () => set({ story: '', title: '', goal: '', milestones: [] }),
}));
