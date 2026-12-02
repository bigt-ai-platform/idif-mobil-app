import type { SignedRecord, CampaignModel, MilestoneStatus, ChainStatus } from '@/types/records';
import { validateRecord } from './validators';
import { isPastDeadline, getDaysLeft } from '@/utils/clock';

export interface ProjectedCampaign {
  id: string;
  projectId: string;
  title: string;
  model: CampaignModel;
  goal: number;
  currency: string;
  valueUsd: number;
  deadline: string;
  termsCid: string;
  status: 'open' | 'closed';
  story?: string;
  coverUrl?: string;
  receiveAddress?: string;
  tokenId?: string;
  equityStatus?: string;
  tokenApproved?: boolean;
  creatorDid: string;
  raised: number;
  pending: number;
  backersCount: number;
  progressPercent: number;
  isExpired: boolean;
  daysLeft: number;
  closedReason?: 'reached' | 'missed';
  txid: string;
}

export interface ProjectedLicense {
  id: string;           // txid of the granting record
  ipId: string;
  licensee: string;
  scope: string;
  royalty: number;
  exclusive: boolean;
  status: 'active' | 'revoked';
  termsCid: string;
  ts: string;
  granterDid: string;
  chainStatus: ChainStatus;
}

export interface ProjectedPost {
  id: string;           // postId
  txid: string;
  authorDid: string;
  body: string;
  attachmentCids: string[];
  linkedIpId?: string;
  linkedIpTitle?: string;
  linkedIpVerified: boolean;
  linkedIpVerifiedAt?: string;
  ts: string;
  chainStatus: ChainStatus;
}

export interface ProjectedPaymentRequest {
  id: string;           // requestId
  txid: string;
  fromDid: string;      // payee = author
  to: string;           // payer DID
  amount: number;
  token: string;
  memo: string;
  due: string;
  status: 'open' | 'paid' | 'cancelled';
  txRef?: string;
  chainStatus: ChainStatus;
  ts: string;
}

export interface WalletActivity {
  id: string;
  label: string;
  amount: number;
  sign: '+' | '-';
  token: string;
  date: string;
  forDid: string;
  verified: boolean | null;  // null = not applicable
  relatedTxid?: string;
  type: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body?: string;
  reason?: string;
  status?: string;
  ts?: string;
  campaignId?: string;
  forDid?: string;
  type?: string;
  read?: boolean;
  targetRoute?: string;
  /** Invitation target, so the accept action can use the real group. */
  groupId?: string;
  inviteRole?: string;
}

export interface ProjectedState {
  ipAssets: Array<{ ipId: string; title: string; ownerDid: string; kind: string; authors: string[]; status: string; txid: string; versions: SignedRecord[] }>;
  /** currentOwnerByIpId – changes only after a confirmed ip-transfer */
  currentOwnerByIpId: Record<string, string>;
  projects: Array<{ id: string; title: string; ownerDid: string; groupId: string; ipId?: string; stage: string; visibility: string; validated: boolean; txid: string }>;
  members: Array<{ groupId: string; did: string; role: string }>;
  worklogs: Array<SignedRecord<'worklog'>>;
  payouts: Array<SignedRecord<'payout'>>;
  campaigns: ProjectedCampaign[];
  pledges: Array<SignedRecord<'pledge'>>;
  milestones: Array<SignedRecord<'campaign-milestone'>>;
  campaignUpdates: Array<SignedRecord<'campaign-update'>>;
  subscriptions: Array<SignedRecord<'subscription'>>;
  kyc: Array<SignedRecord<'kyc-attestation'>>;
  tasks: Array<SignedRecord<'dai-task'>>;
  applications: Array<SignedRecord<'project-application'>>;
  posts: ProjectedPost[];
  licenses: ProjectedLicense[];
  paymentRequests: ProjectedPaymentRequest[];
  walletActivity: WalletActivity[];
  rejectedRecords: SignedRecord[];
  notifications: NotificationItem[];
}

export function maskSupporter(backerDid: string, anon: boolean, viewerDid?: string): string {
  if (!anon) return backerDid;
  if (viewerDid && viewerDid === backerDid) return backerDid;
  return 'Anonymous';
}

export const MAX_PROJECTION_RECORDS = 5000;

export function buildState(records: SignedRecord[]): ProjectedState {
  // Window to most recent 5,000 records if stress-seeded
  const effectiveRecords =
    records.length > MAX_PROJECTION_RECORDS
      ? records.slice(records.length - MAX_PROJECTION_RECORDS)
      : records;

  const accepted = effectiveRecords.filter((r) => r.status !== 'rejected');
  const rejected = effectiveRecords.filter((r) => r.status === 'rejected');

  const registrations = accepted.filter((r): r is SignedRecord<'ip-register'> => r.type === 'ip-register' && r.status === 'confirmed');
  const ipAssets = [...new Set(registrations.map((r) => (r.payload as { ipId: string }).ipId))].map((ipId) => {
    const versions = registrations.filter((r) => (r.payload as { ipId: string }).ipId === ipId);
    const latest = versions[versions.length - 1];
    const transfers = accepted.filter((r) => r.type === 'ip-transfer' && r.status === 'confirmed' && (r.payload as { ipId: string }).ipId === ipId);
    const ownerDid = transfers.length ? (transfers[transfers.length - 1].payload as { newOwner: string }).newOwner : latest.from;
    return { ipId, title: (latest.payload as { title: string }).title, ownerDid, kind: (latest.payload as { kind: string }).kind, authors: (latest.payload as { authors: string[] }).authors, status: latest.status, txid: latest.txid, versions };
  });

  const projectRecords = accepted.filter((r): r is SignedRecord<'project'> => r.type === 'project' && r.status === 'confirmed');
  // Deduplicate by project id (r.to) — keep last occurrence so re-publishes
  // don't produce duplicate React keys in list renderers.
  const projectsById = new Map<string, { id: string; title: string; ownerDid: string; groupId: string; ipId?: string; stage: string; visibility: string; validated: boolean; txid: string }>();
  projectRecords.forEach((r) => {
    projectsById.set(r.to, {
      id: r.to, title: r.payload.title, ownerDid: r.from, groupId: r.payload.groupId, ipId: r.payload.ipId, stage: r.payload.stage, visibility: r.payload.visibility, validated: Boolean(r.payload.validated), txid: r.txid
    });
  });
  const projects = Array.from(projectsById.values());

  const members = accepted
    .filter((r): r is SignedRecord<'group-invite'> => r.type === 'group-invite')
    .filter((r) => r.status === 'confirmed' && r.payload.status === 'accepted')
    .map((r) => ({ groupId: r.payload.groupId, did: r.payload.inviteeDid, role: r.payload.role }));

  const worklogs = accepted.filter((r): r is SignedRecord<'worklog'> => r.type === 'worklog' && r.status === 'confirmed');
  const payouts = accepted.filter((r): r is SignedRecord<'payout'> => r.type === 'payout').map((r) => r.payload.settlementVerified ? r : { ...r, status: 'pending' as const, final: false });

  const allPledges = accepted.filter((r): r is SignedRecord<'pledge'> => r.type === 'pledge');
  const verifiedPledges = allPledges.filter((r) => r.status === 'confirmed' && r.payload.settlementVerified);

  const campaignUpdates = accepted.filter((r): r is SignedRecord<'campaign-update'> => r.type === 'campaign-update' && r.status === 'confirmed');
  const milestones = accepted.filter((r): r is SignedRecord<'campaign-milestone'> => r.type === 'campaign-milestone' && r.status === 'confirmed');

  const campaigns: ProjectedCampaign[] = accepted
    .filter((r): r is SignedRecord<'campaign'> => r.type === 'campaign' && r.status === 'confirmed')
    .map((r) => {
      const pList = allPledges.filter((p) => p.to === r.to);
      const vList = verifiedPledges.filter((p) => p.to === r.to);
      const raised = vList.reduce((sum, p) => sum + p.payload.amount, 0);
      const pending = pList.filter((p) => p.status === 'pending' || !p.payload.settlementVerified).reduce((sum, p) => sum + p.payload.amount, 0);
      const backersCount = new Set(vList.map((p) => p.from)).size;
      const isExpired = isPastDeadline(r.payload.deadline);
      const isClosed = r.payload.status === 'closed' || isExpired;
      const closedReason = isClosed ? (raised >= r.payload.goal ? 'reached' : 'missed') : undefined;
      const progressPercent = r.payload.goal > 0 ? (raised / r.payload.goal) * 100 : 0;

      return {
        id: r.to, projectId: r.payload.projectId, title: r.payload.title, model: r.payload.model,
        goal: r.payload.goal, currency: r.payload.currency, valueUsd: r.payload.valueUsd ?? r.payload.goal,
        deadline: r.payload.deadline, termsCid: r.payload.termsCid, status: isClosed ? 'closed' : 'open',
        story: r.payload.story, coverUrl: r.payload.coverUrl, receiveAddress: r.payload.receiveAddress,
        tokenId: r.payload.tokenId, equityStatus: r.payload.equityStatus,
        tokenApproved: r.payload.tokenApproved, creatorDid: r.from, raised, pending, backersCount,
        progressPercent, isExpired, daysLeft: getDaysLeft(r.payload.deadline), closedReason, txid: r.txid,
      };
    });



  // ── IP ownership map (for validators and renderers) ───────────────────────────
  const currentOwnerByIpId: Record<string, string> = {};
  ipAssets.forEach((a) => { currentOwnerByIpId[a.ipId] = a.ownerDid; });
  // Update from confirmed transfers
  accepted
    .filter((r): r is SignedRecord<'ip-transfer'> => r.type === 'ip-transfer' && r.status === 'confirmed')
    .forEach((r) => { currentOwnerByIpId[(r.payload as { ipId: string }).ipId] = (r.payload as { newOwner: string }).newOwner; });

  // ── Licenses ─────────────────────────────────────────────────────────────
  const licenses: ProjectedLicense[] = accepted
    .filter((r): r is SignedRecord<'ip-license'> => r.type === 'ip-license')
    .map((r) => ({
      id: r.txid,
      ipId: (r.payload as { ipId: string }).ipId,
      licensee: (r.payload as { licensee: string }).licensee,
      scope: (r.payload as { scope: string }).scope ?? '',
      royalty: (r.payload as { royalty: number }).royalty ?? 0,
      exclusive: Boolean((r.payload as { exclusive?: boolean }).exclusive),
      status: ((r.payload as { status?: string }).status ?? 'active') as 'active' | 'revoked',
      termsCid: (r.payload as { termsCid: string }).termsCid ?? '',
      ts: r.ts,
      granterDid: r.from,
      chainStatus: r.status,
    }));

  // ── Posts ───────────────────────────────────────────────────────────────────
  const posts: ProjectedPost[] = accepted
    .filter((r): r is SignedRecord<'post-anchor'> => r.type === 'post-anchor')
    .map((r) => {
      const linkedIpId = (r.payload as { linkedIpId?: string }).linkedIpId;
      const ipAsset = linkedIpId ? ipAssets.find((a) => a.ipId === linkedIpId) : undefined;
      const linkedIpReg = linkedIpId
        ? accepted.find(
            (a) => a.type === 'ip-register' && (a.payload as { ipId: string }).ipId === linkedIpId && a.status === 'confirmed'
          )
        : undefined;
      return {
        id: (r.payload as { postId: string }).postId,
        txid: r.txid,
        authorDid: r.from,
        body: (r.payload as { body: string }).body ?? '',
        attachmentCids: (r.payload as { attachmentCids?: string[] }).attachmentCids ?? [],
        linkedIpId,
        linkedIpTitle: ipAsset?.title ?? linkedIpReg ? (linkedIpReg?.payload as { title?: string })?.title : undefined,
        linkedIpVerified: Boolean(ipAsset) && (currentOwnerByIpId[linkedIpId ?? ''] === r.from || r.from === (linkedIpReg?.from ?? '')),
        linkedIpVerifiedAt: linkedIpReg?.ts,
        ts: r.ts,
        chainStatus: r.status,
      };
    })
    .sort((a, b) => b.ts.localeCompare(a.ts));

  // ── Payment requests ──────────────────────────────────────────────────────
  const paymentRequests: ProjectedPaymentRequest[] = accepted
    .filter((r): r is SignedRecord<'payment-request'> => r.type === 'payment-request')
    .map((r) => ({
      id: (r.payload as { requestId: string }).requestId,
      txid: r.txid,
      fromDid: r.from,
      to: (r.payload as { to: string }).to,
      amount: (r.payload as { amount: number }).amount,
      token: (r.payload as { token: string }).token,
      memo: (r.payload as { memo: string }).memo ?? '',
      due: (r.payload as { due: string }).due,
      status: ((r.payload as { status?: string }).status ?? 'open') as 'open' | 'paid' | 'cancelled',
      txRef: (r.payload as { txRef?: string }).txRef,
      chainStatus: r.status,
      ts: r.ts,
    }));

  // ── Wallet activity (derived) ──────────────────────────────────────────────────
  const walletActivity: WalletActivity[] = [];

  accepted.filter((r): r is SignedRecord<'payout'> => r.type === 'payout').forEach((r) => {
    const pp = r.payload as { toDid: string; amount: number; token: string; projectId: string; settlementVerified: boolean };
    walletActivity.push({
      id: r.txid, label: `Payout to ${pp.toDid.split(':').pop() ?? pp.toDid}`, amount: pp.amount, sign: '-',
      token: pp.token, date: r.ts, forDid: r.from, verified: pp.settlementVerified, relatedTxid: r.txid, type: 'payout',
    });
    walletActivity.push({
      id: `${r.txid}-in`, label: `Payout received`, amount: pp.amount, sign: '+',
      token: pp.token, date: r.ts, forDid: pp.toDid, verified: pp.settlementVerified, relatedTxid: r.txid, type: 'payout-received',
    });
  });

  allPledges.forEach((r) => {
    const pp = r.payload as { campaignId: string; amount: number; currency: string; settlementVerified: boolean };
    const camp = campaigns.find((c) => c.id === pp.campaignId);
    walletActivity.push({
      id: r.txid, label: `Pledge to ${camp?.title ?? pp.campaignId}`, amount: pp.amount, sign: '-',
      token: pp.currency, date: r.ts, forDid: r.from, verified: pp.settlementVerified || null, relatedTxid: r.txid, type: 'pledge-sent',
    });
    if (camp) {
      walletActivity.push({
        id: `${r.txid}-in`, label: `Pledge received`, amount: pp.amount, sign: '+',
        token: pp.currency, date: r.ts, forDid: camp.creatorDid, verified: pp.settlementVerified || null, relatedTxid: r.txid, type: 'pledge-received',
      });
    }
  });

  accepted.filter((r): r is SignedRecord<'subscription'> => r.type === 'subscription').forEach((r) => {
    const sp = r.payload as { tier: string; billing: string; txRef: string; subscriber: string };
    walletActivity.push({
      id: r.txid, label: `${sp.tier} plan (${sp.billing ?? 'monthly'})`, amount: 0, sign: '-',
      token: 'USD', date: r.ts, forDid: sp.subscriber ?? r.from, verified: true, relatedTxid: r.txid, type: 'subscription',
    });
  });

  // ── Notifications (extended for Phase 7) ─────────────────────────────────
  const notifications: NotificationItem[] = rejected.map((r) => ({
    id: `rej-${r.txid}`, title: `${r.type} rejected`, reason: r.rejectReason, status: r.status, ts: r.ts, forDid: r.from, type: 'rejected',
  }));

  campaignUpdates.forEach((up) => {
    const vBackers = verifiedPledges.filter((p) => p.to === up.payload.campaignId).map((p) => p.from);
    new Set(vBackers).forEach((backerDid) => {
      notifications.push({
        id: `update-${up.txid}-${backerDid}`, title: `Update: ${up.payload.title}`, body: up.payload.body,
        campaignId: up.payload.campaignId, ts: up.payload.ts || up.ts, forDid: backerDid, type: 'campaign-update',
        targetRoute: `/funding/${up.payload.campaignId}`,
      });
    });
  });

  milestones.filter((m) => m.payload.status === 'reached').forEach((ms) => {
    const vBackers = verifiedPledges.filter((p) => p.to === ms.payload.campaignId).map((p) => p.from);
    new Set(vBackers).forEach((backerDid) => {
      notifications.push({
        id: `ms-${ms.txid}-${backerDid}`, title: `Milestone Reached: ${ms.payload.title}`,
        campaignId: ms.payload.campaignId, ts: ms.ts, forDid: backerDid, type: 'milestone-reached',
        targetRoute: `/funding/${ms.payload.campaignId}`,
      });
    });
  });

  verifiedPledges.forEach((pl) => {
    const camp = campaigns.find((c) => c.id === pl.to);
    if (camp) {
      notifications.push({
        id: `pledge-${pl.txid}`, title: `New pledge of ${pl.payload.amount} ${pl.payload.currency}`,
        campaignId: camp.id, ts: pl.ts, forDid: camp.creatorDid, type: 'pledge-received',
        targetRoute: `/funding/${camp.id}`,
      });
    }
  });

  // License notifications
  licenses.forEach((lic) => {
    notifications.push({
      id: `lic-${lic.id}`, title: lic.status === 'revoked' ? 'License revoked' : 'License granted',
      body: `Scope: ${lic.scope}`, ts: lic.ts,
      forDid: lic.licensee, type: 'license', targetRoute: `/(tabs)/profile`,
    });
  });

  // KYC notifications
  accepted.filter((r): r is SignedRecord<'kyc-attestation'> => r.type === 'kyc-attestation').forEach((r) => {
    notifications.push({
      id: `kyc-${r.txid}`, title: 'Identity verified',
      body: `Level: ${(r.payload as { tier: string }).tier}`, ts: r.ts,
      forDid: r.to, type: 'identity', targetRoute: `/(tabs)/profile/identity`,
    });
  });

  // Subscription notifications
  accepted.filter((r): r is SignedRecord<'subscription'> => r.type === 'subscription').forEach((r) => {
    notifications.push({
      id: `sub-${r.txid}`, title: 'Plan activated',
      body: `${(r.payload as { tier: string }).tier} plan`, ts: r.ts,
      forDid: (r.payload as { subscriber: string }).subscriber ?? r.from, type: 'billing',
      targetRoute: `/(tabs)/profile/billing`,
    });
  });

  // Group invite notifications
  accepted
    .filter((r): r is SignedRecord<'group-invite'> => r.type === 'group-invite')
    .forEach((r) => {
      const inv = r.payload as { inviteeDid: string; groupId: string; status: string };
      if (inv.status === 'pending' || !inv.status) {
        notifications.push({
          id: `inv-${r.txid}`, title: 'Collaboration invitation',
          body: `You have been invited to a project`, ts: r.ts,
          forDid: inv.inviteeDid, type: 'invitation', targetRoute: `/(tabs)/projects`,
          groupId: inv.groupId, inviteRole: (r.payload as { role?: string }).role,
        });
      }
    });

  // Transfer notifications
  accepted
    .filter((r): r is SignedRecord<'ip-transfer'> => r.type === 'ip-transfer')
    .forEach((r) => {
      const tp = r.payload as { ipId: string; newOwner: string };
      const ipTitle = ipAssets.find((a) => a.ipId === tp.ipId)?.title ?? tp.ipId;
      notifications.push({
        id: `xfer-${r.txid}`, title: 'IP rights transferred',
        body: `"${ipTitle}" transferred to you`, ts: r.ts,
        forDid: tp.newOwner, type: 'transfer', targetRoute: `/(tabs)/projects`,
      });
    });

  return {
    ipAssets, currentOwnerByIpId, projects, members, worklogs, payouts, campaigns, pledges: allPledges,
    milestones, campaignUpdates, subscriptions: accepted.filter((r): r is SignedRecord<'subscription'> => r.type === 'subscription' && r.status === 'confirmed'),
    kyc: accepted.filter((r): r is SignedRecord<'kyc-attestation'> => r.type === 'kyc-attestation' && r.status === 'confirmed'),
    tasks: accepted.filter((r): r is SignedRecord<'dai-task'> => r.type === 'dai-task' && r.status === 'confirmed'),
    applications: accepted.filter((r): r is SignedRecord<'project-application'> => r.type === 'project-application'),
    posts, licenses, paymentRequests, walletActivity,
    rejectedRecords: rejected, notifications,
  };
}

export function validateAndBuildState(records: SignedRecord[]) {
  const projected = records.map((record) => {
    if (record.status === 'rejected') return record;
    const validation = validateRecord(record, { records });
    return validation.ok ? record : { ...record, status: 'rejected' as const, final: true, rejectReason: validation.reason };
  });
  return { records: projected, state: buildState(projected) };
}
