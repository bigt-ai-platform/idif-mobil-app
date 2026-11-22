import { mockDelay } from './mockDelay';
import { mockCampaigns, mockSupporters } from '@/data/campaigns';
import type { Campaign, Supporter } from '@/types';

let campaigns = [...mockCampaigns];

export const fundingService = {
  async list(): Promise<Campaign[]> {
    return mockDelay([...campaigns]);
  },

  async getById(id: string): Promise<Campaign> {
    const campaign = campaigns.find((c) => c.id === id);
    if (!campaign) throw new Error('Campaign not found.');
    return mockDelay({ ...campaign });
  },

  async createCampaign(
    data: Pick<Campaign, 'projectId' | 'title' | 'description' | 'goal' | 'endDate'>
  ): Promise<Campaign> {
    const now = new Date().toISOString();
    const newCampaign: Campaign = {
      id: 'camp_' + Math.random().toString(36).slice(2),
      ...data,
      raised: 0,
      backerCount: 0,
      status: 'draft',
      startDate: now,
      coverImageUrl: 'https://picsum.photos/seed/' + Math.random() + '/800/400',
      perks: [],
    };
    campaigns = [newCampaign, ...campaigns];
    return mockDelay(newCampaign, 800, 1200);
  },

  async cashOut(campaignId: string, amount: number): Promise<{ txId: string }> {
    await mockDelay(null, 1000, 1500); // simulate blockchain payout
    const txId =
      '0x' +
      Array.from({ length: 64 }, () =>
        Math.floor(Math.random() * 16).toString(16)
      ).join('');
    return { txId };
  },

  async getSupporters(campaignId: string): Promise<Supporter[]> {
    return mockDelay(
      mockSupporters.filter(
        (s) =>
          campaigns.some(
            (c) => c.id === campaignId
          )
      )
    );
  },
};
