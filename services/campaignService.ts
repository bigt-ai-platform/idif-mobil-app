import { useLedgerStore } from '@/store/ledgerStore';
import { chainService } from './chainService';
import { settlementService, type SettlementRequest, type SettlementResult } from './settlementService';
import { isPastDeadline } from '@/utils/clock';
import type { SignedRecord, CampaignModel, MilestoneStatus } from '@/types/records';

export const campaignService = {
  /**
   * Closes all campaigns whose deadline has passed according to the clock service.
   * Derives closed status on-chain.
   */
  async closeExpired(): Promise<string[]> {
    const records = useLedgerStore.getState().records;
    const closedIds: string[] = [];

    const openCampaigns = records
      .filter((r): r is SignedRecord<'campaign'> => r.type === 'campaign')
      .filter(
        (camp) =>
          camp.status === 'confirmed' &&
          camp.payload.status === 'open' &&
          isPastDeadline(camp.payload.deadline)
      );

    for (const camp of openCampaigns) {
      useLedgerStore.getState().update(camp.txid, {
        payload: { ...camp.payload, status: 'closed' },
      });
      closedIds.push(camp.to);
    }

    return closedIds;
  },

  /**
   * Anchors a new campaign record.
   */
  async createCampaign(data: {
    projectId: string;
    title: string;
    model: CampaignModel;
    goal: number;
    currency: string;
    valueUsd: number;
    deadline: string;
    termsCid: string;
    story?: string;
    coverUrl?: string;
    receiveAddress?: string;
    tokenId?: string;
    milestones: Array<{ title: string; amount: number }>;
  }, fromDid: string): Promise<string> {
    const campaignId = `camp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

    // Anchor the campaign
    const res = await chainService.anchor(
      'campaign',
      {
        projectId: data.projectId,
        title: data.title,
        model: data.model,
        goal: data.goal,
        currency: data.currency,
        valueUsd: data.valueUsd,
        deadline: data.deadline,
        termsCid: data.termsCid,
        status: 'open',
        story: data.story,
        coverUrl: data.coverUrl,
        receiveAddress: data.receiveAddress,
        tokenId: data.tokenId,
      },
      { from: fromDid, to: campaignId }
    );

    // Anchor the milestones
    for (let i = 0; i < data.milestones.length; i++) {
      const m = data.milestones[i];
      await chainService.anchor(
        'campaign-milestone',
        {
          campaignId,
          index: i,
          title: m.title,
          amount: m.amount,
          status: 'open',
        },
        { from: fromDid, to: campaignId }
      );
    }

    return res.txid;
  },

  /**
   * Posts a creator update to a campaign.
   */
  async postUpdate(data: {
    campaignId: string;
    title: string;
    body: string;
  }, fromDid: string): Promise<string> {
    const updateId = `upd-${Date.now().toString(36)}`;
    const res = await chainService.anchor(
      'campaign-update',
      {
        campaignId: data.campaignId,
        updateId,
        title: data.title,
        body: data.body,
        ts: new Date().toISOString(),
      },
      { from: fromDid, to: data.campaignId }
    );
    return res.txid;
  },

  /**
   * Submits evidence to mark a milestone as reached.
   */
  async submitMilestone(data: {
    campaignId: string;
    index: number;
    title: string;
    amount: number;
    evidenceCid: string;
  }, fromDid: string): Promise<string> {
    const res = await chainService.anchor(
      'campaign-milestone',
      {
        campaignId: data.campaignId,
        index: data.index,
        title: data.title,
        amount: data.amount,
        status: 'reached',
        evidenceCid: data.evidenceCid,
      },
      { from: fromDid, to: data.campaignId }
    );
    return res.txid;
  },

  /**
   * Creates a pending pledge record.
   */
  async createPledge(data: {
    campaignId: string;
    amount: number;
    currency: string;
    txRef: string;
    anon: boolean;
    units?: number;
  }, fromDid: string): Promise<{ txid: string; pledgeRecord: SignedRecord<'pledge'> }> {
    const res = await chainService.anchor(
      'pledge',
      {
        campaignId: data.campaignId,
        amount: data.amount,
        currency: data.currency,
        txRef: data.txRef,
        anon: data.anon,
        settlementVerified: false,
        units: data.units,
      },
      { from: fromDid, to: data.campaignId }
    );

    const record = useLedgerStore.getState().records.find((r) => r.txid === res.txid) as SignedRecord<'pledge'>;
    return { txid: res.txid, pledgeRecord: record };
  },

  /**
   * Verifies settlement for a pledge and updates on-chain state immediately if verified.
   */
  async verifyAndConfirmPledge(
    txid: string,
    req: SettlementRequest
  ): Promise<SettlementResult> {
    const result = await settlementService.verify(req);
    if (result.settled) {
      useLedgerStore.getState().update(txid, {
        status: 'confirmed',
        final: true,
        payload: {
          ...(useLedgerStore.getState().records.find((r) => r.txid === txid)?.payload as any),
          settlementVerified: true,
        },
      });
    }
    return result;
  },
};
