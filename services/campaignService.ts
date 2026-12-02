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
import { randomHex, uploadBlob } from './backend/records';
import { ensureIdentity } from './backend/identity';
import { utf8 } from './backend/did';
import { signAndIssueEquity } from './equityClient';
import { useWalletStore } from '@/store/walletStore';

export type PledgeSubmission =
  | { status: 'settled'; txid: string; txRef: string; verifiedAt: string }
  | { status: 'pending'; txid: string; txRef: string; reason: string }
  | { status: 'failed'; txRef: string; reason: string };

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
      const did = (await ensureIdentity()).did;
      // The campaign record carries one content CID. Persist the story, goal
      // and milestone plan together so the plan survives even though the
      // chain only records milestones once they are reached.
      const termsCid = (
        await uploadBlob(
          did,
          utf8(
            JSON.stringify({
              story: data.story ?? '',
              goal: data.goal,
              currency: data.currency,
              deadline: data.deadline,
              milestones: data.milestones,
              terms: data.termsCid,
            }),
          ),
          'application/json',
        )
      ).cid;
      const isEquity =
        data.model === 'public-equity' || data.model === 'private-equity';
      const wallet = isEquity ? useWalletStore.getState().wallet : null;
      if (isEquity && !wallet) {
        throw new Error('Unlock your wallet to issue the equity token');
      }
      // Create the campaign first so a retry can resume the same issuance row.
      const campaignId = isEquity ? randomHex(16) : undefined;
      const res = await createLiveCampaign({
        campaignId,
        title: data.title,
        campaignModel: data.model,
        goal: data.goal,
        currency: data.currency,
        deadlineMs: Date.parse(data.deadline),
        valueUsd: data.valueUsd,
        tokenId: isEquity ? undefined : data.tokenId,
        // An app project id that is a real group id links the campaign to it.
        groupId: /^[0-9a-f]{64}$/.test(data.projectId) ? data.projectId : undefined,
        summaryCid: termsCid,
      });
      if (isEquity && wallet) {
        try {
          await signAndIssueEquity({
            campaignId: res.campaignId,
            title: data.title,
            model: data.model as 'public-equity' | 'private-equity',
            goal: data.goal,
            termsCid,
            ownerDid: did,
          });
        } catch (error) {
          // The campaign is created and funding stays gated until the order
          // chain approves the issuance; retry uses the same campaign id.
          console.warn(
            'equity issuance pending:',
            error instanceof Error ? error.message : error,
          );
        }
      }
      // Milestone "plans" are not chain records until they are reached.
      await syncBackendState(fromDid).catch((error) => console.warn('backend sync failed', error));
      return res.txid;
    }

    const campaignId = `camp-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const mockEquity =
      data.model === 'public-equity' || data.model === 'private-equity';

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
        equityStatus: mockEquity ? 'approved' : undefined,
        tokenApproved: mockEquity ? true : undefined,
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
      await syncBackendState(fromDid).catch((error) => console.warn('backend sync failed', error));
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
      await syncBackendState(fromDid).catch((error) => console.warn('backend sync failed', error));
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
        units: data.units,
      });
      await syncBackendState(fromDid).catch((error) => console.warn('backend sync failed', error));
      // Refresh from the campaign detail so the caller gets the projected row.
      const synced = useLedgerStore
        .getState()
        .records.filter((r): r is SignedRecord<'pledge'> => r.type === 'pledge' && r.to === data.campaignId)
        .filter((r) => r.from === fromDid && r.payload.amount === data.amount)
        .filter((r) => r.payload.txRef === data.txRef)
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
   * Verify a transfer and only then anchor the pledge.
   *
   * `memo` is the reconciliation reference shown to the backer; `transactionId`
   * is the wallet's actual transfer id and the only value committed to the
   * signed pledge record.
   */
  async submitPledgeAfterPayment(
    data: {
      campaignId: string;
      amount: number;
      currency: string;
      anon: boolean;
      units?: number;
      transactionId: string;
      memo: string;
      recipientAddress: string;
    },
    fromDid: string,
  ): Promise<PledgeSubmission> {
    const verification = await settlementService.verify({
      txRef: data.transactionId,
      toAddress: data.recipientAddress,
      token: data.currency,
      amount: data.amount,
      memo: data.memo,
    });

    if (!verification.settled) {
      return {
        status: 'failed',
        txRef: data.transactionId,
        reason: verification.reason,
      };
    }

    const pledge = await this.createPledge(
      {
        campaignId: data.campaignId,
        amount: data.amount,
        currency: data.currency,
        txRef: data.transactionId,
        anon: data.anon,
        units: data.units,
      },
      fromDid,
    );

    if (isBackendLive) {
      return {
        status: 'pending',
        txid: pledge.txid,
        txRef: data.transactionId,
        reason:
          'Transfer confirmed on chain. The indexer will reconcile this pledge shortly.',
      };
    }

    return {
      status: 'settled',
      txid: pledge.txid,
      txRef: data.transactionId,
      verifiedAt: verification.verifiedAt,
    };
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
      if (isBackendLive) {
        // The indexer's reconciliation is authoritative; never mark a live
        // pledge settled purely from the client's chain-status lookup.
        await syncBackendState().catch((error) => console.warn('backend sync failed', error));
      } else {
        useLedgerStore.getState().update(txid, {
          status: 'confirmed',
          final: true,
          payload: {
            ...(useLedgerStore.getState().records.find((r) => r.txid === txid)?.payload as any),
            settlementVerified: true,
          },
        });
      }
    }
    return result;
  },

  /** Live: read the campaign's projected backers/milestones for a detail view. */
  async getLiveDetail(campaignId: string) {
    return getLiveCampaign(campaignId);
  },
};
