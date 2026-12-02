/**
 * Backend → ledger projection bridge.
 *
 * The existing IDIF screens are built on `useIdifState()` (pure projections of
 * signed ledger records). Rather than duplicate every screen against REST
 * DTOs, the live mode mirrors the backend's rebuildable Postgres projections
 * back into a local, read-only ledger cache with the same `SignedRecord`
 * shapes. Writes still go to the chain as real signed records; the cache is
 * replaced on every sync, exactly like a chain replay.
 */
import { isBackendLive } from './config';
import { ensureIdentity } from './identity';
import {
  getCampaign,
  getIp,
  getProject,
  listCampaigns,
  listIps,
  listInvites,
  listPaymentRequests,
  listPledges,
  listPlans,
  listProjects,
  listSubscriptions,
  type CampaignDetailDto,
  type CampaignDto,
  type IpAssetDto,
  type IpDetailDto,
  type KycAttestationDto,
  type PlanDto,
  type PledgeDto,
  type ProjectDetailDto,
  type ProjectDto,
} from './api';
import { getJson } from './http';
import type { SignedRecord, RecordType, PayloadMap } from '@/types/records';
import { useLedgerStore } from '@/store/ledgerStore';
import { useSettingsStore } from '@/store/settingsStore';
import { demoDataAllowed } from '@/utils/releaseSafety';

const ANON_DID = 'did:idif:anonymous';
const MAX_DETAILS = 25;

function iso(ms: number | null | undefined, fallback = Date.now()): string {
  return new Date(ms ?? fallback).toISOString();
}

function makeRecord<T extends RecordType>(
  type: T,
  from: string,
  to: string,
  payload: PayloadMap[T],
  txid: string,
  ts: number,
): SignedRecord<T> {
  return {
    type,
    from,
    to,
    ts: iso(ts),
    payload,
    sig: 'backend-projection',
    sigScheme: 'mldsa-mock',
    txid,
    status: 'confirmed',
    final: true,
    block: 0,
    confirmations: 6,
  };
}

function toIso(value: string | null | undefined, fallbackMs?: number): string {
  if (!value) return iso(fallbackMs);
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? iso(fallbackMs) : new Date(parsed).toISOString();
}

function ipRecords(asset: IpAssetDto, detail?: IpDetailDto): SignedRecord[] {
  const records: SignedRecord[] = [
    makeRecord(
      'ip-register',
      asset.owner,
      asset.ipId,
      {
        ipId: asset.ipId,
        title: asset.title,
        abstractCid: asset.abstractCid ?? '',
        docCid: asset.docCid ?? '',
        docHash: asset.docHash ?? asset.txid,
        kind: (asset.ipKind ?? 'copyright') as never,
        authors: asset.authors?.length ? asset.authors : [asset.owner],
        license: (asset.license ?? 'proprietary') as never,
        jurisdictions: asset.jurisdictions ?? [],
        version: 1,
      },
      asset.txid,
      asset.ts,
    ),
  ];

  for (const license of detail?.licenses ?? []) {
    records.push(
      makeRecord(
        'ip-license',
        license.licensor,
        license.ipId,
        {
          ipId: license.ipId,
          licensee: license.licensee,
          termsCid: license.termsCid ?? '',
          scope: license.scope ?? '',
          royalty: license.royalty ?? 0,
          exclusive: license.exclusive,
          status: license.status === 'revoked' ? 'revoked' : 'active',
        },
        license.txid,
        license.ts,
      ),
    );
  }

  if (detail?.transfer) {
    records.push(
      makeRecord(
        'ip-transfer',
        detail.transfer.from,
        detail.transfer.ipId,
        { ipId: detail.transfer.ipId, newOwner: detail.transfer.to },
        detail.transfer.txid,
        detail.transfer.ts,
      ),
    );
  }
  return records;
}

function projectRecords(project: ProjectDto, detail?: ProjectDetailDto): SignedRecord[] {
  const records: SignedRecord[] = [
    makeRecord(
      'project',
      project.owner,
      project.projectId,
      {
        groupId: project.projectId,
        ipId: project.ipId ?? undefined,
        title: project.title,
        stage: project.stage ?? 'idea',
        visibility: (project.visibility ?? 'public') as never,
        summaryCid: project.summaryCid ?? undefined,
        validated: project.status === 'active',
      },
      project.txid,
      project.ts,
    ),
  ];

  // Mission clearance: the projector reads accepted `group-invite` records to
  // build the member list. Backend project detail exposes roles per DID.
  const owners = new Set<string>([project.owner]);
  for (const [did, role] of Object.entries(project.roles ?? {})) {
    if (!did || owners.has(did)) continue;
    owners.add(did);
    records.push(
      makeRecord(
        'group-invite',
        project.owner,
        project.projectId,
        {
          groupId: project.projectId,
          inviteeDid: did,
          role: (role === 'owner' ? 'Owner' : role === 'maintainer' ? 'Maintainer' : role === 'viewer' ? 'Viewer' : 'Contributor') as never,
          status: 'accepted',
        },
        `${project.txid}-${did.slice(-12)}`,
        project.ts,
      ),
    );
  }

  for (const worklog of detail?.worklogs ?? []) {
    records.push(
      makeRecord(
        'worklog',
        worklog.contributor,
        worklog.projectId,
        {
          projectId: worklog.projectId,
          hours: worklog.hours,
          desc: worklog.description ?? '',
          description: worklog.description ?? '',
          periodStart: worklog.periodStart ?? '',
          periodEnd: worklog.periodEnd ?? '',
          status: worklog.status === 'settled' ? 'settled' : 'submitted',
          memberDid: worklog.contributor,
        },
        worklog.id,
        worklog.ts,
      ),
    );
  }

  for (const payout of detail?.payouts ?? []) {
    records.push(
      makeRecord(
        'payout',
        payout.payer,
        payout.projectId,
        {
          projectId: payout.projectId,
          toDid: payout.payee,
          amount: payout.amount,
          token: payout.currency,
          worklogIds: payout.worklogIds ?? [],
          txRef: payout.txRef ?? '',
          settlementVerified: payout.status === 'settled',
          payoutId: payout.id,
        },
        payout.id,
        payout.ts,
      ),
    );
  }

  for (const application of detail?.applications ?? []) {
    records.push(
      makeRecord(
        'project-application',
        application.applicant,
        application.projectId,
        {
          applicationId: `${application.projectId}-${application.applicant.slice(-12)}`,
          projectId: application.projectId,
          pitch: application.description ?? '',
          status: application.status as never,
        },
        `${application.projectId}-${application.applicant.slice(-12)}-${application.ts}`,
        application.ts,
      ),
    );
  }

  return records;
}

function campaignRecords(
  campaign: CampaignDto,
  detail?: CampaignDetailDto,
  plans?: Map<string, PlanDto>,
): SignedRecord[] {
  const records: SignedRecord[] = [
    makeRecord(
      'campaign',
      campaign.owner,
      campaign.campaignId,
      {
        projectId: campaign.groupId ?? '',
        campaignId: campaign.campaignId,
        title: campaign.title,
        model: (campaign.campaignModel ?? 'reward') as never,
        goal: campaign.goal,
        currency: campaign.currency,
        valueUsd: campaign.valueUsd ?? campaign.goal,
        deadline: iso(campaign.deadline, Date.now() + 30 * 86400000),
        termsCid: campaign.summaryCid ?? '',
        status: campaign.status === 'open' ? 'open' : 'closed',
        tokenId: campaign.tokenId ?? undefined,
        equityStatus: campaign.equityStatus ?? undefined,
        tokenApproved: campaign.tokenApproved,
      },
      campaign.txid,
      campaign.ts,
    ),
  ];

  for (const milestone of detail?.milestones ?? []) {
    records.push(
      makeRecord(
        'campaign-milestone',
        campaign.owner,
        campaign.campaignId,
        {
          campaignId: campaign.campaignId,
          index: milestone.index,
          title: milestone.title,
          amount: milestone.amount,
          status: (milestone.status ?? 'reached') as never,
          evidenceCid: milestone.evidenceCid ?? undefined,
        },
        milestone.txid,
        milestone.ts,
      ),
    );
  }

  for (const update of detail?.updates ?? []) {
    const [firstLine, ...rest] = (update.body ?? '').split('\n');
    records.push(
      makeRecord(
        'campaign-update',
        update.author,
        campaign.campaignId,
        {
          campaignId: campaign.campaignId,
          updateId: update.id,
          title: firstLine?.slice(0, 80) || 'Update',
          body: rest.join('\n').trim() || update.body || '',
          ts: iso(update.ts),
        },
        update.txid,
        update.ts,
      ),
    );
  }

  for (const pledge of detail?.pledges ?? []) {
    records.push(pledgeRecord(campaign.campaignId, pledge));
  }

  // Plans are projected into subscription records elsewhere; `plans` is kept
  // in the signature so callers can extend campaign projections later.
  void plans;
  return records;
}

function pledgeRecord(campaignId: string, pledge: PledgeDto): SignedRecord<'pledge'> {
  const backer = pledge.backer ?? ANON_DID;
  return makeRecord(
    'pledge',
    backer,
    campaignId,
    {
      campaignId,
      amount: pledge.amount,
      currency: pledge.currency,
      txRef: pledge.txRef ?? undefined,
      anon: pledge.anon,
      anonymous: pledge.anon,
      settlementVerified: pledge.status === 'settled',
      units: pledge.units ?? undefined,
      distributedUnits: pledge.distributedUnits ?? 0,
      backerDid: backer,
    },
    `${campaignId}-${backer}-${pledge.ts}`,
    pledge.ts,
  );
}

function subscriptionRecords(
  subscriptions: Awaited<ReturnType<typeof listSubscriptions>>,
  plans: PlanDto[],
): SignedRecord[] {
  const tierByPlan = new Map(plans.map((plan) => [plan.planId, plan.tier]));
  return subscriptions.map((sub) =>
    makeRecord(
      'subscription',
      sub.subscriber,
      sub.planId,
      {
        subscriber: sub.subscriber,
        tier: tierByPlan.get(sub.planId) ?? sub.planId.slice(0, 12),
        billing: sub.billingPeriod ?? 'monthly',
        periodEnd: toIso(sub.periodEnd),
        txRef: sub.txRef ?? '',
        status: sub.active || sub.status === 'active' ? 'active' : 'expired',
      },
      `${sub.planId}-${sub.subscriber}-${sub.ts}`,
      sub.ts,
    ),
  );
}

function kycRecord(kyc: KycAttestationDto | null): SignedRecord[] {
  if (!kyc) return [];
  return [
    makeRecord(
      'kyc-attestation',
      kyc.owner,
      kyc.owner,
      {
        tier: (kyc.tier === 'accredited' ? 'accredited' : 'basic') as never,
        issuer: kyc.issuer,
        expiresAt: iso(kyc.expiresAt),
        attestationHash: kyc.attestationHash,
      },
      kyc.txid,
      kyc.ts,
    ),
  ];
}

function paymentRequestRecords(
  requests: Awaited<ReturnType<typeof listPaymentRequests>>,
): SignedRecord[] {
  return requests.map((req) =>
    makeRecord(
      'payment-request',
      req.issuer,
      req.id,
      {
        requestId: req.id,
        to: req.payer ?? '',
        amount: req.amount,
        token: req.currency,
        memo: req.description ?? '',
        due: toIso(req.due, req.ts),
        status: (req.status === 'paid' ? 'paid' : req.status === 'cancelled' ? 'cancelled' : 'open') as never,
        txRef: req.txRef ?? undefined,
      },
      req.txid,
      req.ts,
    ),
  );
}

async function settled<T>(values: Promise<T>[]): Promise<(T | null)[]> {
  const results = await Promise.allSettled(values);
  return results.map((result) => (result.status === 'fulfilled' ? result.value : null));
}

export interface BackendSyncResult {
  did: string;
  records: number;
}

/**
 * Pull the backend's projections for one DID and replace the local ledger
 * cache. Safe to call repeatedly; a failed sync leaves the previous cache
 * intact so the UI keeps the last known state.
 */
export async function syncBackendState(didOverride?: string): Promise<BackendSyncResult | null> {
  if (!isBackendLive) return null;
  if (demoDataAllowed(useSettingsStore.getState().demoDataEnabled, isBackendLive, __DEV__)) return null;
  const did = didOverride ?? (await ensureIdentity()).did;
  useLedgerStore.getState().setSyncState('syncing');

  try {
  // Keep the previous cache so a single failed detail read (worklogs, payouts,
  // licenses, KYC) does not erase information we already had for that entity.
  const previous = useLedgerStore.getState().records;

  // Private reads need a bearer token. A failure here means the backend is
  // unreachable or the session cannot be minted; keep the last cache.
  const [
    ownedIps,
    licensedIps,
    projects,
    publicProjects,
    publicCampaigns,
    ownedCampaigns,
    pledges,
    plans,
    subscriptions,
    payments,
    invites,
  ] = await Promise.all([
    // Scope the read to the caller. The server caps a page at 200; filtering a
    // global page on the phone silently drops the user's own records once the
    // indexer holds more than that.
    listIps({ mine: true, limit: 200 }),
    listIps({ licensed: true, limit: 200 }).catch(() => []),
    listProjects({ mine: true, limit: 200 }),
    // Public projects from other DIDs are needed for deep links and the
    // project-application flow; `mine` alone hides them from the cache.
    listProjects({ limit: 200 }).catch(() => []),
    listCampaigns({ limit: 200 }),
    listCampaigns({ mine: true, limit: 200 }).catch(() => []),
    listPledges(did),
    listPlans(),
    listSubscriptions(did),
    listPaymentRequests(did),
    listInvites().catch(() => []),
  ]);

  const campaigns = [...publicCampaigns];
  const campaignSeen = new Set(campaigns.map((campaign) => campaign.campaignId));
  for (const campaign of ownedCampaigns) {
    if (campaignSeen.has(campaign.campaignId)) continue;
    campaignSeen.add(campaign.campaignId);
    campaigns.push(campaign);
  }

  // A licensee is usually neither the owner nor a co-author, so merge the
  // licensed IPs into the list whose details are fetched below.
  const ipIds = new Set(ownedIps.map((asset) => asset.ipId));
  const ips = [...ownedIps];
  for (const asset of licensedIps) {
    if (ipIds.has(asset.ipId)) continue;
    ipIds.add(asset.ipId);
    ips.push(asset);
  }

  const licensedIpIds = new Set(licensedIps.map((asset) => asset.ipId));
  const myIpIds = ips
    .filter(
      (asset) =>
        asset.owner === did ||
        (asset.authors ?? []).includes(did) ||
        licensedIpIds.has(asset.ipId),
    )
    .slice(0, MAX_DETAILS)
    .map((asset) => asset.ipId);
  const myProjectIds = projects
    .filter((project) => project.owner === did || project.roles?.[did] !== undefined)
    .slice(0, MAX_DETAILS)
    .map((project) => project.projectId);
  const campaignIds = Array.from(
    new Set([
      ...campaigns.filter((campaign) => campaign.owner === did).map((campaign) => campaign.campaignId),
      ...pledges.map((pledge) => pledge.campaignId),
    ]),
  ).slice(0, MAX_DETAILS);

  const [ipDetails, projectDetails, campaignDetails] = await Promise.all([
    settled(myIpIds.map((id) => getIp(id))),
    settled(myProjectIds.map((id) => getProject(id, did))),
    settled(campaignIds.map((id) => getCampaign(id, did))),
  ]);

  // /kyc returns the attestation for a DID; kept separate so a missing/err 501
  // KYC service never fails the whole sync.
  let kycAttestation: KycAttestationDto | null = null;
  let kycFailed = false;
  try {
    const res = await getJson<{ attestation: KycAttestationDto | null }>(
      'idif',
      `/kyc?did=${encodeURIComponent(did)}`,
    );
    kycAttestation = res.attestation;
  } catch {
    kycFailed = true;
    kycAttestation = null;
  }

  const ipDetailById = new Map<string, IpDetailDto>();
  ipDetails.forEach((detail) => {
    if (detail) ipDetailById.set(detail.asset.ipId, detail);
  });
  const failedIpDetails = new Set<string>();
  myIpIds.forEach((id, index) => {
    if (!ipDetails[index]) failedIpDetails.add(id);
  });

  const projectDetailById = new Map<string, ProjectDetailDto>();
  projectDetails.forEach((detail) => {
    if (detail) projectDetailById.set(detail.project.projectId, detail);
  });
  const failedProjectDetails = new Set<string>();
  myProjectIds.forEach((id, index) => {
    if (!projectDetails[index]) failedProjectDetails.add(id);
  });

  const campaignDetailById = new Map<string, CampaignDetailDto>();
  campaignDetails.forEach((detail) => {
    if (detail) campaignDetailById.set(detail.campaign.campaignId, detail);
  });
  const failedCampaignDetails = new Set<string>();
  campaignIds.forEach((id, index) => {
    if (!campaignDetails[index]) failedCampaignDetails.add(id);
  });

  const planById = new Map(plans.map((plan) => [plan.planId, plan]));
  const seenProjects = new Set<string>();
  const records: SignedRecord[] = [];

  for (const asset of ips) {
    records.push(...ipRecords(asset, ipDetailById.get(asset.ipId)));
    if (failedIpDetails.has(asset.ipId)) {
      records.push(
        ...previous.filter(
          (record) =>
            (record.type === 'ip-license' || record.type === 'ip-transfer') &&
            (record.payload as { ipId?: string }).ipId === asset.ipId,
        ),
      );
    }
  }
  const recordProjects = [...projects];
  const recordProjectIds = new Set(recordProjects.map((project) => project.projectId));
  for (const project of publicProjects) {
    if (recordProjectIds.has(project.projectId)) continue;
    recordProjectIds.add(project.projectId);
    recordProjects.push(project);
  }
  for (const project of recordProjects) {
    if (seenProjects.has(project.projectId)) continue;
    seenProjects.add(project.projectId);
    records.push(...projectRecords(project, projectDetailById.get(project.projectId)));
    if (failedProjectDetails.has(project.projectId)) {
      records.push(
        ...previous.filter(
          (record) =>
            (record.type === 'worklog' ||
              record.type === 'payout' ||
              record.type === 'project-application') &&
            (record.payload as { projectId?: string }).projectId === project.projectId,
        ),
      );
    }
  }
  for (const invite of invites) {
    const inv = invite.record as {
      from?: unknown;
      groupId?: unknown;
      inviteeDid?: unknown;
      role?: unknown;
      taskDescription?: unknown;
    };
    const groupId = typeof inv.groupId === 'string' ? inv.groupId : '';
    if (!groupId) continue;
    records.push(
      makeRecord(
        'group-invite',
        typeof inv.from === 'string' ? inv.from : ANON_DID,
        groupId,
        {
          groupId,
          inviteeDid:
            typeof inv.inviteeDid === 'string' ? inv.inviteeDid : did,
          role: (typeof inv.role === 'string'
            ? inv.role
            : 'contributor') as never,
          status: 'pending',
          taskDescription:
            typeof inv.taskDescription === 'string'
              ? inv.taskDescription
              : undefined,
        },
        invite.txid,
        invite.ts,
      ),
    );
  }
  for (const campaign of campaigns) {
    records.push(...campaignRecords(campaign, campaignDetailById.get(campaign.campaignId), planById));
    if (failedCampaignDetails.has(campaign.campaignId)) {
      records.push(
        ...previous.filter(
          (record) =>
            (record.type === 'campaign-update' ||
              record.type === 'campaign-milestone' ||
              record.type === 'pledge') &&
            (record.payload as { campaignId?: string }).campaignId === campaign.campaignId,
        ),
      );
    }
  }
  for (const pledge of pledges) {
    const already = (campaignDetailById.get(pledge.campaignId)?.pledges ?? []).some(
      (item) => item.backer === pledge.backer && item.ts === pledge.ts,
    );
    if (!already) records.push(pledgeRecord(pledge.campaignId, pledge));
  }
  records.push(...subscriptionRecords(subscriptions, plans));
  records.push(...kycRecord(kycAttestation));
  if (kycFailed) {
    records.push(
      ...previous.filter(
        (record) => record.type === 'kyc-attestation' && record.from === did,
      ),
    );
  }
  records.push(...paymentRequestRecords(payments));

  // A retained record and a freshly projected one can describe the same event.
  // Keep the last occurrence (fresh list data is appended after retained
  // details) so a settled pledge is not masked by a stale pending copy.
  const byKey = new Map<string, SignedRecord>();
  for (const record of records) {
    byKey.set(`${record.type}:${record.txid}`, record);
  }
  const unique = [...byKey.values()];

  useLedgerStore.getState().replace(unique);
  useLedgerStore.getState().setSyncState('ready');
  return { did, records: unique.length };
  } catch (error) {
    useLedgerStore
      .getState()
      .setSyncState(
        'error',
        error instanceof Error ? error.message : 'Sync failed.',
      );
    throw error;
  }
}
