/**
 * Typed client for the IDIF surface of the dai backend.
 *
 * Reads come from feed-api (`/ip`, `/projects`, `/campaigns`, ...); writes are
 * signed `social.*` records anchored via graph-indexer `/events`. The client
 * never writes serving tables directly — the indexer projects the chain.
 */
import { backendUrls } from './config';
import { getJson, postJson, publicGet, request } from './http';
import { ensureIdentity } from './identity';
import { buildSocialRecord, postProjectRecord, postSignedRecord, randomHex, uploadBlob } from './records';

// ── DTOs (mirror services/feed-api/src/server.ts) ─────────────────────────

export interface IpAssetDto {
  confirmedAt: string;
  ipId: string;
  owner: string;
  ipKind: string;
  title: string;
  docCid?: string | null;
  docHash?: string | null;
  abstractCid?: string | null;
  authors: string[];
  license?: string | null;
  jurisdictions: string[];
  status: string;
  txid: string;
  ts: number;
}

export interface IpLicenseDto {
  ipId: string;
  licensor: string;
  licensee: string;
  termsCid?: string | null;
  scope?: string | null;
  royalty?: number | null;
  exclusive: boolean;
  status: string;
  txid: string;
  ts: number;
}

export interface IpTransferDto {
  ipId: string;
  from: string;
  to: string;
  txid: string;
  ts: number;
}

export interface IpDetailDto {
  asset: IpAssetDto;
  licenses: IpLicenseDto[];
  transfer: IpTransferDto | null;
}

export interface ProjectDto {
  projectId: string;
  owner: string;
  title: string;
  stage?: string | null;
  summaryCid?: string | null;
  ipId?: string | null;
  roles?: Record<string, string>;
  visibility?: 'private' | 'invite' | 'public';
  status: string;
  txid: string;
  ts: number;
}

export interface WorklogDto {
  id: string;
  projectId: string;
  contributor: string;
  hours: number;
  description?: string | null;
  periodStart?: string | null;
  periodEnd?: string | null;
  status: string;
  ts: number;
}

export interface PayoutDto {
  id: string;
  projectId: string;
  payer: string;
  payee: string;
  amount: number;
  currency: string;
  txRef?: string | null;
  worklogIds: string[];
  status: string;
  settledAt?: number | null;
  matchedAmount?: string | null;
  ts: number;
}

export interface ProjectApplicationDto {
  projectId: string;
  applicant: string;
  applyRole?: string | null;
  description?: string | null;
  status: string;
  ts: number;
}

export interface ProjectDetailDto {
  project: ProjectDto;
  worklogs: WorklogDto[];
  payouts: PayoutDto[];
  applications: ProjectApplicationDto[];
}

export interface CampaignDto {
  campaignId: string;
  owner: string;
  groupId?: string | null;
  title: string;
  campaignModel: string;
  goal: number;
  currency: string;
  valueUsd?: number | null;
  tokenId?: string | null;
  equityStatus?: string | null;
  tokenApproved?: boolean;
  deadline?: number | null;
  summaryCid?: string | null;
  ipId?: string | null;
  status: string;
  raised: number;
  backers: number;
  txid: string;
  ts: number;
}

export interface CampaignMilestoneDto {
  campaignId: string;
  index: number;
  title: string;
  amount: number;
  currency: string;
  status: string;
  evidenceCid?: string | null;
  txRef?: string | null;
  txid: string;
  ts: number;
}

export interface CampaignUpdateDto {
  id: string;
  campaignId: string;
  author: string;
  body: string;
  cid?: string | null;
  status?: string | null;
  txid: string;
  ts: number;
}

export interface PledgeDto {
  campaignId: string;
  backer: string | null;
  amount: number;
  currency: string;
  txRef?: string | null;
  anon: boolean;
  status: string;
  /** Allocated equity units for this pledge, when the campaign is equity. */
  units?: number | null;
  /** Operator-confirmed units delivered for this pledge. */
  distributedUnits?: number;
  settledAt?: number | null;
  matchedAmount?: string | null;
  ts: number;
}

export interface CampaignDetailDto {
  campaign: CampaignDto;
  milestones: CampaignMilestoneDto[];
  updates: CampaignUpdateDto[];
  pledges: PledgeDto[];
}

export interface PaymentRequestDto {
  id: string;
  issuer: string;
  payer?: string | null;
  amount: number;
  currency: string;
  description?: string | null;
  due?: string | null;
  status: string;
  txRef?: string | null;
  txid: string;
  ts: number;
}

export interface PlanDto {
  planId: string;
  publisher: string;
  tier: string;
  priceMonthly: number;
  priceYearly?: number | null;
  currency: string;
  featuresCid?: string | null;
  status: string;
  txid: string;
  ts: number;
}

export interface SubscriptionDto {
  billingPeriod?: 'monthly' | 'yearly';
  planId: string;
  subscriber: string;
  periodEnd?: string | null;
  txRef?: string | null;
  status: string;
  active: boolean;
  ts: number;
}

export interface KycAttestationDto {
  owner: string;
  tier: string;
  issuer: string;
  expiresAt: number;
  attestationHash: string;
  status: string;
  txid: string;
  ts: number;
}

export interface KycStatusDto {
  tier: string | null;
  status: 'none' | 'pending' | 'active' | 'rejected' | string;
  expiresAt?: number | null;
  updatedAt?: number | null;
}

export interface ProfileDto {
  did: string;
  displayName?: string;
  avatarCid?: string;
  kind?: string;
  role?: string;
  skills?: string[];
  experience?: string;
  interests?: string[];
  updatedAt?: number;
}

export interface UserSearchDto {
  did: string;
  displayName?: string;
  username?: string | null;
  avatarCid?: string | null;
}

export async function searchUsers(
  query: string,
  did?: string,
  limit = 20,
): Promise<UserSearchDto[]> {
  const q = query.trim();
  if (!q) return [];
  const body = await getJson<{ users?: UserSearchDto[] }>(
    'feed',
    `/users/search${qs({ q, did, limit })}`,
  );
  return body.users ?? [];
}

export interface MatchDto {
  kind: 'project' | 'ip';
  id: string;
  title: string;
  score: number;
  reasons?: string[];
}

export interface NotificationDto {
  id: string;
  type?: string;
  title?: string;
  body?: string;
  ts?: number;
  read?: boolean;
  [key: string]: unknown;
}

/** One entry from feed-api `/feeds/public` or `/feeds/home`. */
export interface FeedItemDto {
  cid: string;
  author: string;
  ts: number;
  mime?: string;
  displayName?: string;
  avatarCid?: string;
  snippet?: string | null;
  images?: string[];
  fileName?: string;
  sensitive?: boolean;
  replyTo?: string;
  quoteCid?: string;
  lang?: string | null;
}

export interface ChainStatusDto {
  status: string;
  [key: string]: unknown;
}

// ── helpers ───────────────────────────────────────────────────────────────

function qs(params: Record<string, string | number | boolean | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined) continue;
    search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

async function myDid(): Promise<string> {
  return (await ensureIdentity()).did;
}

// ── IP registry ───────────────────────────────────────────────────────────

export async function listIps(opts: {
  did?: string;
  mine?: boolean;
  licensed?: boolean;
  kind?: string;
  q?: string;
  docHash?: string;
  limit?: number;
} = {}): Promise<IpAssetDto[]> {
  const body = await getJson<{ items?: IpAssetDto[] }>(
    'idif',
    `/ip${qs({
      did: opts.did,
      mine: opts.mine ? 1 : undefined,
      licensed: opts.licensed ? 1 : undefined,
      kind: opts.kind,
      q: opts.q,
      docHash: opts.docHash,
      limit: opts.limit,
    })}`,
  );
  return body.items ?? [];
}

export function getIp(ipId: string): Promise<IpDetailDto> {
  return getJson<IpDetailDto>('idif', `/ip/${encodeURIComponent(ipId)}`);
}

export function ipCertificateUrl(ipId: string): string {
  return `${backendUrls.idif}/ip/${encodeURIComponent(ipId)}/certificate`;
}

export async function registerIp(input: {
  title: string;
  ipKind: string;
  authors?: string[];
  license?: string;
  jurisdictions?: string[];
  docBytes?: Uint8Array;
  docMime?: string;
  /** Pre-uploaded document digest/CID (the publisher already hashed the bytes). */
  docCid?: string;
  docHash?: string;
  abstractBytes?: Uint8Array;
  abstractCid?: string;
  abstractMime?: string;
}): Promise<{ ipId: string; txid: string; status: 'pending' | 'confirmed'; docCid?: string; abstractCid?: string }> {
  const did = await myDid();
  const ipId = randomHex(16);

  const docCid = input.docCid ??
    (input.docBytes
      ? (await uploadBlob(did, input.docBytes, input.docMime ?? 'application/octet-stream')).cid
      : undefined);
  const abstractCid = input.abstractCid ??
    (input.abstractBytes
      ? (await uploadBlob(did, input.abstractBytes, input.abstractMime ?? 'text/markdown')).cid
      : undefined);

  const record = buildSocialRecord(
    'ip-register',
    {
      ipId,
      title: input.title,
      kind: input.ipKind as never,
      docCid: docCid ?? `cid:${ipId}-documents`,
      docHash: input.docHash ?? docCid ?? ipId,
      abstractCid: abstractCid ?? `cid:${ipId}-abstract`,
      authors: input.authors ?? [did],
      license: (input.license ?? 'proprietary') as never,
      jurisdictions: input.jurisdictions ?? [],
    },
    did,
    ipId,
  );
  const { txid, status } = await postSignedRecord(record);
  return { ipId, txid, status, docCid, abstractCid };
}

export async function licenseIp(input: {
  ipId: string;
  licensee: string;
  termsCid?: string;
  scope?: string;
  royalty?: number;
  exclusive?: boolean;
}): Promise<void> {
  const did = await myDid();
  await postSignedRecord(buildSocialRecord('ip-license', input as never, did, input.ipId));
}

export async function transferIp(input: { ipId: string; newOwner: string }): Promise<void> {
  const did = await myDid();
  await postSignedRecord(buildSocialRecord('ip-transfer', input as never, did, input.ipId));
}

// ── projects / workspace ──────────────────────────────────────────────────

export interface ProjectInviteDto {
  txid: string;
  record: Record<string, unknown>;
  ts: number;
}

/** Pending project invitations addressed to the signed-in DID. */
export async function listInvites(): Promise<ProjectInviteDto[]> {
  const body = await getJson<{ items?: ProjectInviteDto[] }>('idif', '/invites');
  return body.items ?? [];
}

export async function listProjects(opts: { did?: string; mine?: boolean; q?: string; limit?: number } = {}): Promise<ProjectDto[]> {
  const body = await getJson<{ items?: ProjectDto[] }>(
    'idif',
    `/projects${qs({ did: opts.did, mine: opts.mine ? 1 : undefined, q: opts.q, limit: opts.limit })}`,
  );
  return body.items ?? [];
}

export function getProject(projectId: string, did?: string): Promise<ProjectDetailDto> {
  return getJson<ProjectDetailDto>('idif', `/projects/${encodeURIComponent(projectId)}${qs({ did })}`);
}

export async function createProject(input: {
  title: string;
  stage?: string;
  ipId?: string;
  summary?: string;
  groupId?: string;
  visibility?: 'private' | 'invite' | 'public';
}): Promise<{ projectId: string; txid: string; status: 'pending' | 'confirmed' }> {
  const did = await myDid();
  const groupId = input.groupId && /^[0-9a-f]{64}$/.test(input.groupId)
    ? input.groupId
    : randomHex(32);

  const summaryCid = input.summary?.trim()
    ? (await uploadBlob(did, new TextEncoder().encode(input.summary), 'text/markdown')).cid
    : undefined;

  const record = buildSocialRecord(
    'project',
    {
      groupId,
      title: input.title,
      stage: input.stage ?? 'idea',
      visibility: input.visibility ?? 'private',
      summaryCid,
      ipId: input.ipId,
    },
    did,
    groupId,
  );
  const { txid, status } = await postProjectRecord(record, input.title);
  return { projectId: groupId, txid, status };
}

export async function logWorklog(input: {
  projectId: string;
  hours: number;
  description?: string;
  periodStart?: string;
  periodEnd?: string;
}): Promise<void> {
  const did = await myDid();
  await postSignedRecord(
    buildSocialRecord('worklog', input as never, did, input.projectId),
  );
}

export async function recordPayout(input: {
  projectId: string;
  toDid: string;
  amount: number;
  currency?: string;
  txRef?: string;
  worklogIds?: string[];
}): Promise<void> {
  const did = await myDid();
  await postSignedRecord(buildSocialRecord('payout', input as never, did, input.projectId));
}

export function verifyPayout(payoutId: string): Promise<{ settled: boolean; [key: string]: unknown }> {
  return request('idif', `/payouts/${encodeURIComponent(payoutId)}/verify`, { method: 'GET' });
}

export async function applyToProject(input: {
  projectId: string;
  applyRole?: string;
  description?: string;
}): Promise<void> {
  const did = await myDid();
  await postSignedRecord(buildSocialRecord('project-application', input as never, did, input.projectId));
}

export async function listProjectApplications(opts: { project?: string; did?: string }): Promise<ProjectApplicationDto[]> {
  const body = await getJson<{ items?: ProjectApplicationDto[] }>('idif', `/project-applications${qs(opts)}`);
  return body.items ?? [];
}

// ── campaigns ─────────────────────────────────────────────────────────────

export async function listCampaigns(opts: { did?: string; mine?: boolean; status?: string; q?: string; limit?: number } = {}): Promise<CampaignDto[]> {
  const body = await getJson<{ items?: CampaignDto[] }>(
    'idif',
    `/campaigns${qs({ did: opts.did, mine: opts.mine ? 1 : undefined, status: opts.status, q: opts.q, limit: opts.limit })}`,
  );
  return body.items ?? [];
}

export function getCampaign(campaignId: string, did?: string): Promise<CampaignDetailDto> {
  return getJson<CampaignDetailDto>('idif', `/campaigns/${encodeURIComponent(campaignId)}${qs({ did })}`);
}

export async function listPledges(did?: string): Promise<PledgeDto[]> {
  const viewer = did ?? (await myDid());
  const body = await getJson<{ items?: PledgeDto[] }>('idif', `/pledges${qs({ did: viewer })}`);
  return body.items ?? [];
}

export async function createCampaign(input: {
  campaignId?: string;
  title: string;
  campaignModel: string;
  goal: number;
  currency?: string;
  deadlineMs?: number;
  valueUsd?: number;
  tokenId?: string;
  groupId?: string;
  summaryCid?: string;
  ipId?: string;
  status?: string;
}): Promise<{ campaignId: string; txid: string }> {
  const did = await myDid();
  const campaignId = input.campaignId ?? randomHex(16);
  const record = buildSocialRecord(
    'campaign',
    {
      campaignId,
      title: input.title,
      model: input.campaignModel as never,
      goal: input.goal,
      currency: input.currency ?? 'BIG',
      deadline: input.deadlineMs,
      valueUsd: input.valueUsd,
      tokenId: input.tokenId,
      projectId: input.groupId ?? '',
      summaryCid: input.summaryCid,
      ipId: input.ipId,
      status: (input.status ?? 'open') as never,
    } as never,
    did,
    campaignId,
  );
  const { txid } = await postSignedRecord(record);
  return { campaignId, txid };
}

export interface EquityIssueInput {
  campaignId: string;
  tokenId: string;
  ownerPubkey: string;
  ownerSignature: string;
  legalDocHash: string;
  totalUnits: number;
}

export function issueEquityToken(
  input: EquityIssueInput,
): Promise<{
  campaignId: string;
  tokenId: string;
  status: string;
  approved: boolean;
  txid?: string | null;
  profileOk?: boolean;
}> {
  return request('idif', '/equity/issue', { method: 'POST', body: input });
}

export async function pledgeCampaign(input: {
  campaignId: string;
  amount: number;
  currency?: string;
  txRef?: string;
  anon?: boolean;
  units?: number;
}): Promise<void> {
  const did = await myDid();
  await postSignedRecord(
    buildSocialRecord(
      'pledge',
      {
        campaignId: input.campaignId,
        amount: input.amount,
        currency: input.currency ?? 'BIG',
        txRef: input.txRef,
        anon: input.anon,
        settlementVerified: false,
        units: input.units,
      },
      did,
      input.campaignId,
    ),
  );
}

export async function postCampaignUpdate(input: {
  campaignId: string;
  title?: string;
  body: string;
  status?: string;
}): Promise<void> {
  const did = await myDid();
  await postSignedRecord(
    buildSocialRecord(
      'campaign-update',
      { ...input, ts: new Date().toISOString() } as never,
      did,
      input.campaignId,
    ),
  );
}

export async function submitCampaignMilestone(input: {
  campaignId: string;
  index: number;
  title: string;
  amount: number;
  evidenceCid?: string;
  status?: string;
}): Promise<void> {
  const did = await myDid();
  await postSignedRecord(
    buildSocialRecord(
      'campaign-milestone',
      { ...input, status: input.status ?? 'reached' } as never,
      did,
      input.campaignId,
    ),
  );
}

// ── billing ───────────────────────────────────────────────────────────────

export async function listPaymentRequests(did?: string): Promise<PaymentRequestDto[]> {
  const viewer = did ?? (await myDid());
  const body = await getJson<{ items?: PaymentRequestDto[] }>('idif', `/payment-requests${qs({ did: viewer })}`);
  return body.items ?? [];
}

export async function createPaymentRequest(input: {
  requestId?: string;
  amount: number;
  currency?: string;
  payerDid?: string;
  description?: string;
  due?: string;
}): Promise<void> {
  const did = await myDid();
  const requestId = input.requestId ?? randomHex(16);
  await postSignedRecord(
    buildSocialRecord(
      'payment-request',
      {
        requestId,
        to: input.payerDid ?? did,
        amount: input.amount,
        token: input.currency ?? 'BIG',
        memo: input.description ?? '',
        due: input.due ?? new Date(Date.now() + 14 * 86400000).toISOString(),
        status: 'open',
        payerDid: input.payerDid,
      } as never,
      did,
      requestId,
    ),
  );
}

export async function listPlans(): Promise<PlanDto[]> {
  const body = await publicGet<{ items?: PlanDto[] }>('idif', '/plans');
  return body.items ?? [];
}

export async function listSubscriptions(did?: string): Promise<SubscriptionDto[]> {
  const viewer = did ?? (await myDid());
  const body = await getJson<{ items?: SubscriptionDto[] }>('idif', `/subscriptions${qs({ did: viewer })}`);
  return body.items ?? [];
}

/** Ask the backend to verify a plan payment before anchoring the subscription. */
export async function verifyPlanPayment(input: {
  txRef: string;
  planId: string;
  amount: number;
  period?: 'monthly' | 'yearly';
}): Promise<void> {
  const did = await myDid();
  await request('idif', '/billing/verify', {
    method: 'POST',
    body: { ...input, did },
  });
}

export async function subscribeToPlan(input: {
  planId: string;
  tier: string;
  periodEnd: string;
  txRef?: string;
}): Promise<void> {
  const did = await myDid();
  await postSignedRecord(
    buildSocialRecord('subscription', input as never, did, input.planId),
  );
}

// ── KYC ───────────────────────────────────────────────────────────────────

export function getKycStatus(did?: string): Promise<KycStatusDto> {
  return getJson('kyc', `/kyc/status${qs({ did })}`);
}

export async function createKycSession(tier: string): Promise<{ reference: string; url: string; provider: string }> {
  const did = await myDid();
  return request('kyc', '/kyc/session', { method: 'POST', body: { did, tier } });
}

export async function anchorKycAttestation(): Promise<void> {
  const did = await myDid();
  const body = await request<{ attestation?: Record<string, unknown> }>(
    'kyc',
    `/kyc/attestation${qs({ did })}`,
    {
      method: 'GET',
    },
  );
  const draft = body.attestation ?? body;
  const record = {
    ...draft,
    type: 'social.kyc-attestation',
    from: did,
    to: did,
    ts: Date.now(),
  };
  await postSignedRecord(record);
  // Refresh the projection cache so the identity screen flips to verified
  // without requiring a reload.
  const { syncBackendState } = await import('./sync');
  await syncBackendState(did).catch((error) => console.warn('backend sync failed', error));
}

// ── feeds ─────────────────────────────────────────────────────────────────

/**
 * Read the social feed projection.
 *
 * `for-you` uses the public timeline; `following` uses the viewer's follow
 * graph on feed-api. Both return post-anchor cards, not ledger records.
 */
export async function listFeed(opts: {
  tab: 'for-you' | 'following';
  did?: string;
  limit?: number;
}): Promise<FeedItemDto[]> {
  const limit = Math.min(Math.max(opts.limit ?? 40, 1), 100);
  const path =
    opts.tab === 'following'
      ? `/feeds/home${qs({ did: opts.did, limit })}`
      : `/feeds/public${qs({ limit, did: opts.did })}`;
  const body = await getJson<{ items?: FeedItemDto[] }>('feed', path);
  return body.items ?? [];
}

// ── profiles / matching / notifications ──────────────────────────────────

export async function getProfile(did?: string): Promise<ProfileDto | null> {
  const viewer = did ?? (await myDid());
  try {
    return await getJson<ProfileDto>('feed', `/profiles${qs({ did: viewer })}`);
  } catch {
    return null;
  }
}

export async function setProfile(input: {
  displayName?: string;
  role?: string;
  skills?: string[];
  experience?: string;
  interests?: string[];
}): Promise<void> {
  const did = await myDid();
  await postSignedRecord(buildSocialRecord('profile', input as never, did, did));
}

export async function matchProjects(q: string, limit = 20): Promise<MatchDto[]> {
  const did = await myDid();
  const body = await getJson<{ items?: MatchDto[] }>('idif', `/idif/match${qs({ q, did, limit })}`);
  return body.items ?? [];
}

export async function listNotifications(did?: string): Promise<NotificationDto[]> {
  const viewer = did ?? (await myDid());
  const body = await getJson<{ notifications?: NotificationDto[] }>('feed', `/notifications${qs({ did: viewer })}`);
  return body.notifications ?? [];
}

/** Send a content report to the backend operator queue. */
export async function submitContentReport(input: {
  targetId: string;
  targetType: 'post' | 'profile' | 'campaign' | 'message';
  reason: string;
  details?: string;
}): Promise<{ ok: boolean; id: string }> {
  return postJson<{ ok: boolean; id: string }>('idif', '/reports', input);
}

/** Remove the signed-in DID's server-side projections and push tokens. */
export async function deleteAccountData(): Promise<{
  ok: boolean;
  referenceId: string;
  removedProjects: number;
  removedIps: number;
  removedPushTokens: number;
}> {
  return postJson('idif', '/account/delete', {});
}

// ── user preferences (survive reinstall) ──────────────────────────────────

export async function getUserState<T>(key: string): Promise<T | null> {
  const body = await getJson<{ value: T | null }>(
    'idif',
    `/user-state/${encodeURIComponent(key)}`,
  );
  return body.value ?? null;
}

export async function setUserState<T>(key: string, value: T): Promise<T> {
  const body = await request<{ value: T }>(
    'idif',
    `/user-state/${encodeURIComponent(key)}`,
    { method: 'PUT', body: { value } },
  );
  return body.value;
}

/** Server-side slice of the account export (local ledger data is added app-side). */
export function getServerAccountExport(): Promise<Record<string, unknown>> {
  return getJson<Record<string, unknown>>('idif', '/account/export');
}

// ── chain relay ───────────────────────────────────────────────────────────

export function chainTransactionStatus(txid: string): Promise<ChainStatusDto> {
  return postJson<ChainStatusDto>('feed', '/chain/getTransactionStatus', { txHash: txid });
}

/** Status of an IDIF submission authored by the signed-in DID. */
export function getRecordStatus(txid: string): Promise<{
  status: 'pending' | 'confirmed';
  chainTxid: string | null;
  chainConfirmedAt: string | null;
}> {
  return getJson('idif', `/events/${encodeURIComponent(txid)}`);
}
