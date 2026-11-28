import type { SignedRecord, RecordType } from '@/types/records';
import {
  MIN_CAMPAIGN_DAYS,
  MAX_CAMPAIGN_DAYS,
  MIN_EQUITY_PLEDGE,
  REQUIRE_SUBSCRIPTION_FOR_CAMPAIGN,
  ESCROW_ENABLED,
  MAX_POST_LENGTH,
  SUBSCRIPTION_MEMO_PREFIX,
  SYSTEM_ISSUER_DID,
  PLANS,
} from '@/constants/config';
import { nextPeriodEnd } from '@/utils/entitlements';

export interface ValidationState {
  records: SignedRecord[];
  activeMembers?: string[];
  currentOwnerByIpId?: Record<string, string>;
}

const ipIdPattern = /^[0-9a-fA-F]{32}$/;
const groupIdPattern = /^[0-9a-fA-F]{64}$/;

export function validateRecord(
  record: SignedRecord,
  state: ValidationState
): { ok: true } | { ok: false; reason: string } {
  const p = record.payload as Record<string, unknown>;

  // ── IP format checks ──────────────────────────────────────────────────────
  const requiresIpId = record.type === 'ip-register' || record.type === 'ip-license' || record.type === 'ip-transfer';
  if ((requiresIpId || 'ipId' in p) && (typeof p.ipId !== 'string' || !ipIdPattern.test(p.ipId)))
    return { ok: false, reason: 'ipId must be 32 hexadecimal characters.' };

  const requiresGroupId = record.type === 'project' || record.type === 'group-create' || record.type === 'group-invite';
  if ((requiresGroupId || 'groupId' in p) && (typeof p.groupId !== 'string' || !groupIdPattern.test(p.groupId)))
    return { ok: false, reason: 'groupId must be 64 hexadecimal characters.' };

  // ── IP ownership checks ───────────────────────────────────────────────────
  if (record.type === 'ip-transfer' || record.type === 'ip-license') {
    const ipId = String(p.ipId ?? record.to);
    const latest = [...state.records].reverse().find(
      (r) => r.type === 'ip-register' && (r.payload as { ipId: string }).ipId === ipId && r.status === 'confirmed'
    );
    const latestTransfer = [...state.records].reverse().find(
      (r) => r.type === 'ip-transfer' && r.status === 'confirmed' && (r.payload as { ipId: string }).ipId === ipId
    );
    const owner =
      state.currentOwnerByIpId?.[ipId] ??
      (latestTransfer?.payload as { newOwner: string } | undefined)?.newOwner ??
      latest?.from;
    if (!owner) return { ok: false, reason: 'IP asset was not found in the confirmed ledger.' };
    if (record.from !== owner) return { ok: false, reason: `Only the current IP owner (${owner}) can create ${record.type}.` };
  }

  // ── Worklog ────────────────────────────────────────────────────────────────
  if (record.type === 'worklog') {
    const projectId = String(p.projectId ?? record.to);
    const member = String(p.memberDid ?? record.from);
    const project = state.records.find(
      (r) => r.type === 'project' && r.to === projectId && r.status === 'confirmed'
    );
    const active =
      state.activeMembers?.includes(member) ??
      (project?.from === member ||
        state.records.some(
          (r) =>
            r.type === 'group-invite' &&
            (r.payload as { inviteeDid: string; status: string }).inviteeDid === member &&
            (r.payload as { status: string }).status === 'accepted'
        ));
    if (record.from !== member || !active || !project)
      return { ok: false, reason: 'Worklogs can only be submitted by an active member of the project.' };
  }

  // ── Payout ────────────────────────────────────────────────────────────────
  if (record.type === 'payout') {
    const projectId = String(p.projectId ?? '');
    const project = state.records.find(
      (r) => r.type === 'project' && r.to === projectId && r.status === 'confirmed'
    );
    if (!project) return { ok: false, reason: 'Payouts require a confirmed project record.' };
    if (project.from !== record.from) return { ok: false, reason: 'Only the project owner can issue a payout.' };
  }

  // ── Campaign ──────────────────────────────────────────────────────────────
  if (record.type === 'campaign' && p.status === 'open') {
    // Only project owner may create
    const projectId = String(p.projectId ?? '');
    const project = state.records.find(
      (r) => r.type === 'project' && r.to === projectId && r.status === 'confirmed'
    );
    if (!project) return { ok: false, reason: 'Campaign requires a confirmed project.' };
    if (project.from !== record.from) return { ok: false, reason: 'Only the project owner can create a campaign.' };

    // Goal > 0
    if (typeof p.goal !== 'number' || p.goal <= 0) return { ok: false, reason: 'Campaign goal must be greater than zero.' };

    // Deadline range
    const deadline = typeof p.deadline === 'string' ? Date.parse(p.deadline) : 0;
    const minDeadline = Date.now() + MIN_CAMPAIGN_DAYS * 86400000;
    const maxDeadline = Date.now() + MAX_CAMPAIGN_DAYS * 86400000;
    if (isNaN(deadline) || deadline < minDeadline || deadline > maxDeadline)
      return { ok: false, reason: `Campaign deadline must be between ${MIN_CAMPAIGN_DAYS} and ${MAX_CAMPAIGN_DAYS} days from now.` };

    // Story length
    const story = typeof p.story === 'string' ? p.story : '';
    if (story.length < 50 || story.length > 2000)
      return { ok: false, reason: 'Campaign story must be between 50 and 2000 characters.' };

    // Equity: requires valid KYC attestation on the owner
    if (p.model === 'public-equity' || p.model === 'private-equity') {
      const hasValidKyc = state.records.some(
        (r) =>
          r.type === 'kyc-attestation' &&
          r.from === record.from &&
          r.status === 'confirmed' &&
          Date.parse((r.payload as { expiresAt: string }).expiresAt) > Date.now()
      );
      if (!hasValidKyc) return { ok: false, reason: 'Equity campaigns require a valid, unexpired KYC attestation.' };
    }

    // Subscription gate (optional flag)
    if (REQUIRE_SUBSCRIPTION_FOR_CAMPAIGN) {
      const hasSub = state.records.some(
        (r) =>
          r.type === 'subscription' &&
          r.from === record.from &&
          r.status === 'confirmed' &&
          (r.payload as { status: string }).status === 'active' &&
          Date.parse((r.payload as { periodEnd: string }).periodEnd) > Date.now()
      );
      if (!hasSub) return { ok: false, reason: 'An active subscription is required to create a campaign.' };
    }

    // One open campaign per project
    const existingOpen = state.records.some(
      (r) =>
        r.type === 'campaign' &&
        r.status === 'confirmed' &&
        r.txid !== record.txid &&
        (r.payload as { projectId: string; status: string }).projectId === projectId &&
        (r.payload as { status: string }).status === 'open'
    );
    if (existingOpen) return { ok: false, reason: 'This project already has an open campaign.' };
  }

  // ── Campaign update ────────────────────────────────────────────────────────
  if (record.type === 'campaign-update') {
    const campaignId = String(p.campaignId ?? '');
    const campaign = state.records.find(
      (r) => r.type === 'campaign' && r.to === campaignId && r.status === 'confirmed'
    );
    if (!campaign) return { ok: false, reason: 'Campaign update requires a confirmed campaign.' };
    if (campaign.from !== record.from) return { ok: false, reason: 'Only the campaign owner can post updates.' };
  }

  // ── Campaign milestone ─────────────────────────────────────────────────────
  if (record.type === 'campaign-milestone') {
    const campaignId = String(p.campaignId ?? '');
    const campaign = state.records.find(
      (r) => r.type === 'campaign' && r.to === campaignId && r.status === 'confirmed'
    );
    if (!campaign) return { ok: false, reason: 'Milestone requires a confirmed campaign.' };

    const milestoneStatus = String(p.status ?? '');
    const isOwner = campaign.from === record.from;

    // Total milestones cannot exceed campaign goal
    const existingMilestones = state.records.filter(
      (r) =>
        r.type === 'campaign-milestone' &&
        r.status !== 'rejected' &&
        r.txid !== record.txid &&
        (r.payload as { campaignId: string }).campaignId === campaignId
    );
    const totalAmount =
      existingMilestones.reduce((sum, r) => sum + Number((r.payload as { amount: number }).amount || 0), 0) +
      Number(p.amount ?? 0);
    const campaignGoal = Number((campaign.payload as { goal: number }).goal || 0);
    if (campaignGoal > 0 && totalAmount > campaignGoal) {
      return { ok: false, reason: 'Milestone totals cannot exceed campaign goal.' };
    }

    // 'reached' only by owner with evidence
    if (milestoneStatus === 'reached') {
      if (!isOwner) return { ok: false, reason: 'Only the campaign owner can mark milestones as reached.' };
      if (!p.evidenceCid) return { ok: false, reason: 'Evidence is required to mark a milestone as reached.' };
    }

    // Approved, released, refunded require ESCROW_ENABLED
    if (['approved', 'released', 'refunded'].includes(milestoneStatus)) {
      if (!ESCROW_ENABLED) return { ok: false, reason: 'Escrow is not enabled.' };
    }
  }

  // ── Pledge ────────────────────────────────────────────────────────────────
  if (record.type === 'pledge') {
    if (typeof p.amount !== 'number' || p.amount <= 0)
      return { ok: false, reason: 'Pledge amount must be greater than zero.' };

    const campaignId = String(p.campaignId ?? record.to);
    const campaign = state.records.find(
      (r) => r.type === 'campaign' && r.to === campaignId && r.status === 'confirmed'
    );
    const cp = campaign?.payload as {
      status?: string; deadline?: string; model?: string; projectId?: string
    } | undefined;

    if (!campaign || cp?.status !== 'open' || !cp.deadline || Date.parse(cp.deadline) <= Date.now())
      return { ok: false, reason: 'Pledges require an open, unexpired campaign.' };

    // Cannot pledge to own campaign
    if (campaign.from === record.from)
      return { ok: false, reason: 'You cannot pledge to your own campaign.' };

    // txRef required and must be unique
    if (!p.txRef) return { ok: false, reason: 'A transaction reference is required.' };
    const dupTxRef = state.records.some(
      (r) =>
        r.type === 'pledge' &&
        r.status !== 'rejected' &&
        r.txid !== record.txid &&
        (r.payload as { txRef: string }).txRef === p.txRef
    );
    if (dupTxRef) return { ok: false, reason: 'This transaction reference has already been used.' };

    // KYC required for equity backers
    if (cp.model === 'public-equity' || cp.model === 'private-equity') {
      const hasKyc = state.records.some(
        (r) =>
          r.type === 'kyc-attestation' &&
          r.from === record.from &&
          r.status === 'confirmed' &&
          Date.parse((r.payload as { expiresAt: string }).expiresAt) > Date.now()
      );
      if (!hasKyc) return { ok: false, reason: 'A valid KYC attestation is required for equity campaigns.' };
    }

    // Equity minimum
    if ((cp.model === 'public-equity' || cp.model === 'private-equity') && p.amount < MIN_EQUITY_PLEDGE)
      return { ok: false, reason: `Equity campaigns require a minimum pledge of ${MIN_EQUITY_PLEDGE} BIG.` };
  }


  // ── Post-anchor ───────────────────────────────────────────────────────────
  if (record.type === 'post-anchor') {
    const body = typeof p.body === 'string' ? p.body : '';
    if (body.length < 1 || body.length > MAX_POST_LENGTH)
      return { ok: false, reason: `Post body must be between 1 and ${MAX_POST_LENGTH} characters.` };
    // Author must have a profile record
    const hasProfile = state.records.some(
      (r) => r.type === 'profile' && r.from === record.from && r.status === 'confirmed'
    );
    if (!hasProfile)
      return { ok: false, reason: 'You must have a profile record to post.' };
    // If linking an IP, the author must own it
    if (p.linkedIpId) {
      const ipId = String(p.linkedIpId);
      const reg = [...state.records].reverse().find(
        (r) => r.type === 'ip-register' && (r.payload as { ipId: string }).ipId === ipId && r.status === 'confirmed'
      );
      const xfer = [...state.records].reverse().find(
        (r) => r.type === 'ip-transfer' && r.status === 'confirmed' && (r.payload as { ipId: string }).ipId === ipId
      );
      const owner = (xfer?.payload as { newOwner?: string } | undefined)?.newOwner ?? reg?.from;
      if (!owner || owner !== record.from)
        return { ok: false, reason: 'You can only link an IP idea that you own.' };
    }
  }

  // ── IP-license extended rules (exclusive conflict, revoke) ────────────────
  if (record.type === 'ip-license') {
    const ipId = String(p.ipId ?? record.to);
    const licensee = String(p.licensee ?? '');
    const royalty = Number(p.royalty ?? 0);
    const status = String(p.status ?? '');

    // Licensee must not be the owner
    if (licensee === record.from)
      return { ok: false, reason: 'The licensee cannot be the IP owner.' };

    // Licensee must have a profile
    const licenseeProfile = state.records.some(
      (r) => r.type === 'profile' && r.from === licensee && r.status === 'confirmed'
    );
    if (!licenseeProfile)
      return { ok: false, reason: 'Licensee must have a registered profile.' };

    // Royalty must be 0–100 with one decimal precision
    if (typeof royalty !== 'number' || royalty < 0 || royalty > 100 || !/^\d+(\.\d)?$/.test(String(royalty)))
      return { ok: false, reason: 'Royalty must be between 0 and 100 with at most one decimal place.' };

    if (status === 'active') {
      // Cannot grant a new license if an active exclusive one already exists
      const hasExclusive = state.records.some(
        (r) =>
          r.type === 'ip-license' &&
          r.status === 'confirmed' &&
          r.txid !== record.txid &&
          (r.payload as { ipId: string; exclusive: boolean; status: string }).ipId === ipId &&
          (r.payload as { exclusive: boolean }).exclusive === true &&
          (r.payload as { status: string }).status === 'active'
      );
      if (hasExclusive)
        return { ok: false, reason: 'An active exclusive license already exists for this IP.' };
    }

    if (status === 'revoked') {
      // Revoke: the revoking record must still come from the current owner (already checked above)
      const original = state.records.find(
        (r) =>
          r.type === 'ip-license' &&
          r.status === 'confirmed' &&
          (r.payload as { ipId: string; licensee: string }).ipId === ipId &&
          (r.payload as { licensee: string }).licensee === licensee &&
          (r.payload as { status: string }).status === 'active'
      );
      if (!original)
        return { ok: false, reason: 'No active license found to revoke for that licensee.' };
    }
  }

  // ── IP-transfer: self-transfer and target checks ──────────────────────────
  if (record.type === 'ip-transfer') {
    const newOwner = String((p as { newOwner?: string }).newOwner ?? '');
    if (!newOwner) return { ok: false, reason: 'A target DID is required for transfer.' };
    if (newOwner === record.from) return { ok: false, reason: 'Cannot transfer to yourself.' };
    // Target must have a profile
    const targetProfile = state.records.some(
      (r) => r.type === 'profile' && r.from === newOwner && r.status === 'confirmed'
    );
    if (!targetProfile)
      return { ok: false, reason: 'Transfer target must have a registered profile.' };
  }

  // ── Payment-request ───────────────────────────────────────────────────────
  if (record.type === 'payment-request') {
    const amount = Number(p.amount ?? 0);
    if (amount <= 0) return { ok: false, reason: 'Payment request amount must be greater than zero.' };
    const due = typeof p.due === 'string' ? Date.parse(p.due) : 0;
    if (isNaN(due) || due < Date.now())
      return { ok: false, reason: 'Due date cannot be in the past.' };
    const to = String((p as { to?: string }).to ?? '');
    if (!to) return { ok: false, reason: 'A recipient is required.' };
    if (to === record.from)
      return { ok: false, reason: 'Cannot request payment from yourself.' };
  }

  // ── Subscription ──────────────────────────────────────────────────────────
  if (record.type === 'subscription') {
    const txRef = String(p.txRef ?? '');
    if (!txRef) return { ok: false, reason: 'A transaction reference is required for a subscription.' };

    // txRef must be unique across all subscription records
    const dupSub = state.records.some(
      (r) =>
        r.type === 'subscription' &&
        r.status !== 'rejected' &&
        r.txid !== record.txid &&
        (r.payload as { txRef: string }).txRef === txRef
    );
    if (dupSub) return { ok: false, reason: 'This transaction reference has already been used for a subscription.' };

    // Verify memo prefix format
    const tier = String((p as { tier?: string }).tier ?? '');
    const expectedMemo = `${SUBSCRIPTION_MEMO_PREFIX}:${tier}`;
    const billing: 'monthly' | 'yearly' = (p as { billing?: string }).billing === 'yearly' ? 'yearly' : 'monthly';
    const plan = PLANS[tier];
    if (!plan) return { ok: false, reason: `Unknown subscription plan: ${tier}.` };

    // Verify the amount matches the plan price for the billing period
    const expectedAmount = billing === 'yearly' ? plan.priceYearly : plan.priceMonthly;
    if (plan.priceConfirmed) {
      const amount = Number((p as { amount?: number }).amount ?? -1);
      if (amount !== -1 && amount !== expectedAmount)
        return { ok: false, reason: `Expected ${expectedAmount} ${plan.token} for ${tier} ${billing} plan.` };
    }
    void expectedMemo; // memo checked off-chain by settlementService
  }

  // ── KYC-attestation: only from system issuer ──────────────────────────────
  if (record.type === 'kyc-attestation') {
    if (record.from !== SYSTEM_ISSUER_DID)
      return { ok: false, reason: `KYC attestations can only be issued by the system issuer (${SYSTEM_ISSUER_DID}).` };
    const expiresAt = typeof p.expiresAt === 'string' ? Date.parse(p.expiresAt as string) : 0;
    if (isNaN(expiresAt) || expiresAt <= Date.now())
      return { ok: false, reason: 'KYC attestation expiry must be in the future.' };
  }

  return { ok: true };
}

export function isRecordType(value: string): value is RecordType {
  return [
    'ip-register', 'ip-license', 'ip-transfer', 'project', 'worklog', 'payout',
    'campaign', 'campaign-update', 'pledge', 'campaign-milestone', 'payment-request',
    'subscription-plan', 'subscription', 'kyc-attestation', 'profile', 'space-access',
    'project-application', 'dai-task', 'group-create', 'group-invite', 'post-anchor',
    'follow', 'unfollow',
    'block', 'unblock',
    'group-join', 'group-join-request', 'group-leave',
  ].includes(value);
}
