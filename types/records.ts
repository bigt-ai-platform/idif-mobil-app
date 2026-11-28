export type RecordType =
  | 'ip-register' | 'ip-license' | 'ip-transfer' | 'project' | 'worklog' | 'payout'
  | 'campaign' | 'campaign-update' | 'pledge' | 'campaign-milestone' | 'payment-request'
  | 'subscription-plan' | 'subscription' | 'kyc-attestation' | 'profile' | 'space-access'
  | 'project-application' | 'dai-task' | 'group-create' | 'group-invite' | 'post-anchor'
  | 'follow' | 'unfollow'
  | 'block' | 'unblock'
  | 'group-join' | 'group-join-request' | 'group-leave';

export type ChainStatus = 'pending' | 'confirmed' | 'rejected';
export type IpKind = 'patent' | 'copyright' | 'trademark' | 'tradesecret' | 'design';
export type LicenseKind = 'proprietary' | 'open' | 'custom';
export type CampaignModel = 'free' | 'reward' | 'public-equity' | 'private-equity';
export type MilestoneStatus = 'open' | 'reached' | 'approved' | 'released' | 'refunded';
export type WorklogStatus = 'submitted' | 'settled';
export type TeamRole = 'Owner' | 'Maintainer' | 'Contributor' | 'Viewer';
export type ApplicationStatus = 'submitted' | 'accepted' | 'declined' | 'withdrawn';
export type TaskStatus = 'open' | 'in-progress' | 'done' | 'blocked' | 'archived';
export type SpaceAccess = 'private' | 'acl' | 'public';

/** Roles a person can have in the people directory */
export type PersonRole = 'Creator' | 'Freelancer' | 'Investor' | 'Supporter';

/** A row in the Looking For list on a project */
export interface LookingForEntry {
  role: TeamRole;
  skills: string[];
  note?: string;
}

export interface PayloadMap {
  'ip-register': { ipId: string; title: string; abstractCid: string; docCid: string; docHash: string; kind: IpKind; authors: string[]; license: LicenseKind; jurisdictions: string[]; timestampOnly?: boolean; version?: number; groupId?: string };
  'ip-license': { licenseId?: string; ipId: string; licensee: string; termsCid: string; scope: string; royalty: number; exclusive: boolean; status?: 'active' | 'revoked' };
  'ip-transfer': { ipId: string; newOwner: string; reason?: string };
  project: {
    groupId: string;
    ipId?: string;
    title: string;
    stage: string;
    visibility: 'private' | 'invite' | 'public';
    summaryCid?: string;
    validated?: boolean;
    /** Phase 5: collaboration fields */
    openForCollaborators?: boolean;
    lookingFor?: LookingForEntry[];
    category?: string;
    summary?: string;
  };
  worklog: { projectId: string; hours: number; desc: string; periodStart: string; periodEnd: string; status: WorklogStatus; memberDid: string; description?: string };
  payout: { projectId: string; toDid: string; amount: number; token: string; worklogIds: string[]; txRef: string; settlementVerified: boolean; payoutId?: string };
  campaign: { projectId: string; title: string; model: CampaignModel; goal: number; currency: string; valueUsd: number; deadline: string; termsCid: string; status: 'open' | 'closed'; story?: string; coverUrl?: string; receiveAddress?: string; tokenId?: string; campaignId?: string; equityStatus?: string; tokenApproved?: boolean };
  'campaign-update': { campaignId: string; updateId: string; title: string; body: string; ts: string };
  pledge: { campaignId: string; amount: number; currency: string; txRef?: string; anon?: boolean; settlementVerified?: boolean; units?: number; distributedUnits?: number; backerDid?: string; anonymous?: boolean; escrowAddress?: string };
  'campaign-milestone': { campaignId: string; index: number; title: string; amount: number; status: MilestoneStatus; evidenceCid?: string };
  'payment-request': {
    requestId: string;
    to: string;        // DID of payee (author = payee)
    amount: number;
    token: string;
    memo: string;
    due: string;       // ISO date
    status: 'open' | 'paid' | 'cancelled';
    txRef?: string;
  };
  'subscription-plan': { tier: string; priceMonthly: number; priceYearly: number; token: string };
  subscription: {
    subscriber: string;
    tier: string;
    billing: 'monthly' | 'yearly';
    periodEnd: string;
    txRef: string;
    status: 'active' | 'expired';
  };
  'kyc-attestation': { tier: 'basic' | 'accredited'; issuer: string; expiresAt: string; attestationHash: string };
  profile: {
    handle?: string;
    displayName: string;
    avatarUrl?: string;
    role: string;
    skills?: string[];
    experience?: string;
    interests?: string[];
    /** Chain address for receiving payments */
    chainAddress?: string;
  };
  'space-access': {
    spaceId: string;
    did?: string; // legacy single-did
    access: SpaceAccess;
    acl?: string[]; // DIDs allowed when access === 'acl'
  };
  'project-application': {
    applicationId: string;
    projectId: string;
    pitch: string;
    rateExpectation?: number; // BIG per hour, optional
    status: ApplicationStatus;
    agreedRate?: number; // set on accept
    /** Owner decision records name the applicant explicitly. */
    applicant?: string;
    applyRole?: TeamRole;
    description?: string;
  };
  'dai-task': {
    taskId: string;
    projectId?: string;
    title: string;
    description?: string;
    /** Chain board field; falls back to `description`. */
    spec?: string;
    assignee?: string; // DID
    status: TaskStatus;
    due?: string; // ISO date
    createdBy?: string; // DID
    priority?: number;
    tags?: string[];
    result?: string;
  };
  'group-create': { groupId: string; title: string; ownerDid: string };
  'group-invite': {
    groupId: string;
    inviteeDid: string;
    role: TeamRole;
    status: string;
    taskDescription?: string;
  };
  'group-join': { groupId: string; inviteId?: string };
  'group-join-request': { groupId: string; message?: string };
  'group-leave': { groupId: string };
  'post-anchor': {
    postId: string;
    body: string;           // 1–5000 chars
    attachmentCids?: string[];
    linkedIpId?: string;    // must be an IP the author owns
    /** Live mode: the body is stored as a blob at this CID. */
    cid?: string;
    mime?: string;
    images?: string[];
    fileName?: string;
    text?: string;
  };
  follow: { targetDid: string };
  unfollow: { targetDid: string };
  block: { targetDid: string };
  unblock: { targetDid: string };
}

export type RecordPayload<T extends RecordType = RecordType> = T extends RecordType ? PayloadMap[T] : never;

export interface SignedRecord<T extends RecordType = RecordType> {
  type: T;
  from: string;
  to: string;
  ts: string;
  payload: PayloadMap[T];
  sig: string;
  sigScheme: 'mldsa-mock';
  txid: string;
  status: ChainStatus;
  final: boolean;
  rejectReason?: string;
  block?: number;
  confirmations?: number;
}

export type ChainRecord = SignedRecord & { txId: string; recordType: RecordType };
