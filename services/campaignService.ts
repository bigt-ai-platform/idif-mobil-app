import { useLedgerStore } from '@/store/ledgerStore';
import { chainService } from './chainService';
import { settlementService, type SettlementRequest, type SettlementResult } from './settlementService';
import { isPastDeadline } from '@/utils/clock';
import type { SignedRecord, CampaignModel } from '@/types/records';
import { isBackendLive } from './backend/config';
import {
  createCampaign as createLiveCampaign,
  pledgeCampaign as pledgeLiveCampaign,
  postCampaignUpdate as postLiveCampaignUpdate,
  submitCampaignMilestone as submitLiveMilestone,
  getCampaign as getLiveCampaign,
} from './backend/api';
import { syncBackendState } from './backend/sync';

export const campaignService = {
  /**
   * Closes all campaigns whose deadline has passed according to the clock service.
   * In live mode the backend derives closure from the chain; nothing to write.
   */
  async closeExpired(): Promise<string[]> {
    if (isBackendLive) return [];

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
    milestones: { title: string; amount: number }[];
  }, fromDid: string): Promise<string> {
    if (isBackendLive) {
      const res = await createLiveCampaign({
        title: data.title,
        campaignModel: data.model,
        goal: data.goal,
        currency: data.currency,
        deadlineMs: Date.parse(data.deadline),
        valueUsd: data.valueUsd,
        tokenId: data.tokenId,
        // An app project id that is a real group id links the campaign to it.
        groupId: /^[0-9a-f]{64}$/.test(data.projectId) ? data.projectId : undefined,
        // Campaign stories are long-form and live off chain; the chain keeps
        // the summary/terms hash only.
        summaryCid: undefined,
      });
      // Milestone "plans" are not chain records until they are reached.
      await syncBackendState(fromDid).catch(() => undefined);
      return res.txid;
    }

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
    if (isBackendLive) {
      await postLiveCampaignUpdate({
        campaignId: data.campaignId,
        title: data.title,
        body: data.body,
      });
      await syncBackendState(fromDid).catch(() => undefined);
      return data.campaignId;
    }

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
    if (isBackendLive) {
      await submitLiveMilestone({ ...data, status: 'reached' });
      await syncBackendState(fromDid).catch(() => undefined);
      return data.campaignId;
    }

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
   * Creates a pledge record. Live pledges stay pending until the indexer's
   * settlement pass verifies the backer's on-chain transfer (`txRef`).
   */
  async createPledge(data: {
    campaignId: string;
    amount: number;
    currency: string;
    txRef: string;
    anon: boolean;
    units?: number;
  }, fromDid: string): Promise<{ txid: string; pledgeRecord: SignedRecord<'pledge'> }> {
    if (isBackendLive) {
      await pledgeLiveCampaign({
        campaignId: data.campaignId,
        amount: data.amount,
        currency: data.currency,
        txRef: data.txRef,
        anon: data.anon,
      });
      await syncBackendState(fromDid).catch(() => undefined);
      // Refresh from the campaign detail so the caller gets the projected row.
      const synced = useLedgerStore
        .getState()
        .records.filter((r): r is SignedRecord<'pledge'> => r.type === 'pledge' && r.to === data.campaignId)
        .filter((r) => r.from === fromDid && r.payload.amount === data.amount)
        .sort((a, b) => Date.parse(b.ts) - Date.parse(a.ts))[0];
      if (synced) return { txid: synced.txid, pledgeRecord: synced };
      // The projection may lag a moment; return a local pending row so the UI
      // can show the transfer reference while the indexer catches up.
      const txid = `${data.campaignId}-${fromDid}-${Date.now()}`;
      const pending: SignedRecord<'pledge'> = {
        type: 'pledge',
        from: fromDid,
        to: data.campaignId,
        ts: new Date().toISOString(),
        payload: {
          campaignId: data.campaignId,
          amount: data.amount,
          currency: data.currency,
          txRef: data.txRef,
          anon: data.anon,
          settlementVerified: false,
        },
        sig: 'pending',
        sigScheme: 'mldsa-mock',
        txid,
        status: 'pending',
        final: false,
      };
      return { txid, pledgeRecord: pending };
    }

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
      if (isBackendLive) {
        await syncBackendState(req.toAddress).catch(() => undefined);
      }
    }
    return result;
  },

  /** Live: read the campaign's projected backers/milestones for a detail view. */
  async getLiveDetail(campaignId: string) {
    return getLiveCampaign(campaignId);
  },
};
