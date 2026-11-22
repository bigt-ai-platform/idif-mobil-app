import { create } from 'zustand';
import type { Campaign } from '@/types';

interface FundingState {
  campaigns: Campaign[];
  setCampaigns: (campaigns: Campaign[]) => void;
  upsertCampaign: (campaign: Campaign) => void;
}

export const useFundingStore = create<FundingState>()((set) => ({
  campaigns: [],
  setCampaigns: (campaigns) => set({ campaigns }),
  upsertCampaign: (campaign) =>
    set((state) => {
      const exists = state.campaigns.some((c) => c.id === campaign.id);
      return {
        campaigns: exists
          ? state.campaigns.map((c) =>
              c.id === campaign.id ? campaign : c
            )
          : [campaign, ...state.campaigns],
      };
    }),
}));
