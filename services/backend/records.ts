/**
 * Signed `social.*` record construction for the dai chain.
 *
 * The app's ledger types are a local projection cache; on the live backend the
 * source of truth is a signed record anchored through the graph-indexer. This
 * module maps the app's record payloads onto the canonical dai record shapes,
 * signs the canonical digest with the device identity, and posts the event.
 *
 * Must stay byte-compatible with `packages/core/src/records.ts` /
 * `recordSig.ts` in ../dai. Unknown record types are rejected loudly rather
 * than silently anchored with a wrong shape.
 */
import * as Crypto from 'expo-crypto';
import { backendUrls } from './config';
import { request } from './http';
import { canonicalRecordJson, isValidDidKey, recordDigestHex, sha256Hex, utf8 } from './did';
import { signRecordDigest } from './identity';
import type { PayloadMap, RecordType } from '@/types/records';

export type SocialRecord = Record<string, unknown> & {
  type: string;
  from: string;
  to: string;
  ts: number;
  sig?: string;
  sigScheme?: string;
};

export function randomHex(bytes = 32): string {
  return Array.from(Crypto.getRandomBytes(bytes))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function optional<T>(record: Record<string, unknown>, key: string, value: T | undefined | null): void {
  if (value !== undefined && value !== null) record[key] = value;
}

function toMs(value: string | number | undefined): number | undefined {
  if (value === undefined) return undefined;
  if (typeof value === 'number') return value;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

function isGroupId(value: string | undefined): value is string {
  return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
}

/** Optional fields that the chain validates as sha256 hex (cid/docHash). */
function hex64(value: unknown): string | undefined {
  return typeof value === 'string' && /^[0-9a-f]{64}$/.test(value) ? value : undefined;
}

/** `periodStart`/`periodEnd` must be real ISO dates when present. */
function isoOrUndefined(value: unknown): string | undefined {
  if (typeof value !== 'string' || !value.trim()) return undefined;
  return Number.isNaN(Date.parse(value)) ? undefined : value;
}

/**
 * Build the canonical dai record for one app record. `from` is the signer and
 * `to` the app's target id (ipId, campaignId, groupId, projectId, ...).
 */
export function buildSocialRecord(
  type: RecordType,
  payload: PayloadMap[RecordType],
  from: string,
  to: string,
  ts: number = Date.now(),
): SocialRecord {
  const p = payload as Record<string, any>;

  switch (type) {
    case 'ip-register': {
      const record: SocialRecord = {
        type: 'social.ip-register',
        from,
        to: p.ipId ?? to,
        title: String(p.title ?? ''),
        ipKind: p.kind ?? p.ipKind,
        status: 'registered',
        ts,
      };
      optional(record, 'docCid', hex64(p.docCid));
      optional(record, 'docHash', hex64(p.docHash) ?? sha256Hex(utf8(`${p.ipId ?? to}:${p.title ?? ''}`)));
      optional(record, 'abstractCid', hex64(p.abstractCid));
      optional(record, 'authors', Array.isArray(p.authors) ? p.authors.filter((d: unknown) => typeof d === 'string' && isValidDidKey(d)) : undefined);
      optional(record, 'license', p.license);
      optional(record, 'jurisdictions', Array.isArray(p.jurisdictions) ? p.jurisdictions : undefined);
      return record;
    }
    case 'ip-license': {
      const record: SocialRecord = {
        type: 'social.ip-license',
        from,
        to: p.ipId ?? to,
        licensee: String(p.licensee ?? ''),
        status: p.status ?? 'active',
        ts,
      };
      optional(record, 'termsCid', hex64(p.termsCid));
      optional(record, 'scope', p.scope);
      optional(record, 'royalty', typeof p.royalty === 'number' ? p.royalty : undefined);
      optional(record, 'exclusive', typeof p.exclusive === 'boolean' ? p.exclusive : undefined);
      return record;
    }
    case 'ip-transfer': {
      return {
        type: 'social.ip-transfer',
        from,
        to: p.ipId ?? to,
        newOwner: String(p.newOwner ?? ''),
        ts,
      };
    }
    case 'project': {
      const groupId = isGroupId(p.groupId) ? p.groupId : isGroupId(to) ? to : '';
      if (!groupId) throw new Error('A project must target a 64-hex group id.');
      const record: SocialRecord = {
        type: 'social.project',
        from,
        to: groupId,
        groupId,
        title: String(p.title ?? ''),
        status: 'active',
        ts,
      };
      optional(record, 'stage', p.stage);
      optional(record, 'summaryCid', p.summaryCid);
      optional(record, 'ipId', p.ipId);
      optional(record, 'visibility', p.visibility);
      optional(record, 'roles', p.roles);
      return record;
    }
    case 'worklog': {
      const record: SocialRecord = {
        type: 'social.worklog',
        from,
        to: p.projectId ?? to,
        hours: Number(p.hours ?? 0),
        status: p.status === 'settled' ? 'settled' : 'submitted',
        ts,
      };
      optional(record, 'description', p.description ?? p.desc);
      optional(record, 'periodStart', isoOrUndefined(p.periodStart));
      optional(record, 'periodEnd', isoOrUndefined(p.periodEnd));
      return record;
    }
    case 'payout': {
      const record: SocialRecord = {
        type: 'social.payout',
        from,
        to: p.projectId ?? to,
        toDid: String(p.toDid ?? ''),
        amount: Number(p.amount ?? 0),
        currency: p.token ?? p.currency ?? 'BIG',
        status: p.status ?? 'recorded',
        ts,
      };
      optional(record, 'txRef', p.txRef);
      optional(record, 'worklogIds', Array.isArray(p.worklogIds) ? p.worklogIds : undefined);
      return record;
    }
    case 'campaign': {
      const record: SocialRecord = {
        type: 'social.campaign',
        from,
        to: p.campaignId ?? to,
        title: String(p.title ?? ''),
        campaignModel: p.model ?? p.campaignModel ?? 'reward',
        goal: Number(p.goal ?? 0),
        currency: p.currency ?? 'BIG',
        status: p.status ?? 'open',
        ts,
      };
      optional(record, 'deadline', toMs(p.deadline));
      optional(record, 'valueUsd', typeof p.valueUsd === 'number' ? p.valueUsd : undefined);
      optional(record, 'tokenId', p.tokenId);
      optional(record, 'groupId', isGroupId(p.projectId) ? p.projectId : undefined);
      optional(record, 'summaryCid', hex64(p.summaryCid) ?? hex64(p.termsCid));
      optional(record, 'ipId', p.ipId);
      return record;
    }
    case 'campaign-update': {
      const body = [p.title, p.body].filter(Boolean).join('\n\n');
      return {
        type: 'social.campaign-update',
        from,
        to: p.campaignId ?? to,
        body,
        cid: hex64(p.cid) ?? sha256Hex(utf8(body)),
        status: p.status,
        ts,
      };
    }
    case 'campaign-milestone': {
      // The backend only knows reached/approved/released/refunded. An app
      // "open" milestone is just a plan and is not anchored.
      if (p.status === 'open') throw new Error('OPEN_MILESTONE_NOT_ON_CHAIN');
      return {
        type: 'social.campaign-milestone',
        from,
        to: p.campaignId ?? to,
        index: Number(p.index ?? 0),
        title: String(p.title ?? ''),
        amount: Number(p.amount ?? 0),
        currency: p.currency ?? 'BIG',
        status: p.status ?? 'reached',
        evidenceCid: hex64(p.evidenceCid),
        txRef: p.txRef,
        ts,
      };
    }
    case 'pledge': {
      const record: SocialRecord = {
        type: 'social.pledge',
        from,
        to: p.campaignId ?? to,
        amount: Number(p.amount ?? 0),
        currency: p.currency ?? 'BIG',
        // Settlement is derived by the trusted verifier, never claimed by the
        // backer's signed record.
        status: 'pending',
        ts,
      };
      optional(record, 'txRef', p.txRef);
      if (p.anon || p.anonymous) record.anon = true;
      return record;
    }
    case 'payment-request': {
      const record: SocialRecord = {
        type: 'social.payment-request',
        from,
        to: p.requestId ?? to,
        amount: Number(p.amount ?? 0),
        currency: p.token ?? p.currency ?? 'BIG',
        status: p.status ?? 'open',
        ts,
      };
      const payer = p.payerDid ?? (typeof p.to === 'string' && p.to !== from ? p.to : undefined);
      optional(record, 'toDid', payer);
      optional(record, 'description', p.memo ?? p.description);
      optional(record, 'due', p.due);
      optional(record, 'txRef', p.txRef);
      return record;
    }
    case 'subscription-plan': {
      const record: SocialRecord = {
        type: 'social.subscription-plan',
        from,
        to: p.planId ?? to,
        tier: String(p.tier ?? ''),
        priceMonthly: Number(p.priceMonthly ?? 0),
        currency: p.token ?? p.currency ?? 'BIG',
        status: p.status ?? 'active',
        ts,
      };
      optional(record, 'priceYearly', typeof p.priceYearly === 'number' ? p.priceYearly : undefined);
      optional(record, 'featuresCid', p.featuresCid);
      return record;
    }
    case 'subscription': {
      const record: SocialRecord = {
        type: 'social.subscription',
        from,
        // The app identifies a plan by tier (e.g. Freelancer); the chain uses
        // the plan id as the target. Use tier as the fallback so a purchase
        // lands on the plan the user actually selected.
        to: p.planId ?? p.tier ?? to,
        periodEnd: p.periodEnd,
        status: p.status ?? 'active',
        ts,
      };
      optional(record, 'txRef', p.txRef);
      return record;
    }
    case 'kyc-attestation': {
      return {
        type: 'social.kyc-attestation',
        from,
        to: from,
        tier: p.tier ?? 'basic',
        issuer: p.issuer ?? 'did:web:kyc.partner',
        expiresAt: toMs(p.expiresAt),
        attestationHash: p.attestationHash,
        status: 'active',
        ts,
      };
    }
    case 'profile': {
      const record: SocialRecord = {
        type: 'social.profile',
        from,
        to: from,
        ts,
      };
      optional(record, 'displayName', p.displayName);
      optional(record, 'avatarCid', p.avatarCid);
      optional(record, 'role', p.role);
      optional(record, 'skills', Array.isArray(p.skills) ? p.skills : undefined);
      optional(record, 'experience', p.experience);
      optional(record, 'interests', Array.isArray(p.interests) ? p.interests : undefined);
      return record;
    }
    case 'space-access': {
      const record: SocialRecord = {
        type: 'social.space-access',
        from,
        to: from,
        access: p.access ?? 'private',
        ts,
      };
      if (p.access === 'acl') record.acl = Array.isArray(p.acl) ? p.acl.filter(Boolean) : [];
      return record;
    }
    case 'project-application': {
      // The app models its own lifecycle (`submitted`) and title-cased roles;
      // the chain schema uses lowercase roles and applied/accepted/...
      const statusMap: Record<string, string> = {
        submitted: 'applied',
        pending: 'applied',
        applied: 'applied',
        accepted: 'accepted',
        declined: 'declined',
        withdrawn: 'withdrawn',
      };
      const role = String(p.applyRole ?? p.role ?? 'contributor').toLowerCase();
      const record: SocialRecord = {
        type: 'social.project-application',
        from,
        to: p.projectId ?? to,
        toDid: p.applicant ?? from,
        status: statusMap[String(p.status ?? 'applied')] ?? 'applied',
        ts,
      };
      optional(record, 'applyRole', role);
      optional(record, 'description', p.description ?? p.pitch);
      return record;
    }
    case 'dai-task': {
      const statusMap: Record<string, string> = {
        open: 'pending',
        'in-progress': 'claimed',
        done: 'done',
        blocked: 'blocked',
        archived: 'archived',
        pending: 'pending',
        claimed: 'claimed',
      };
      const record: SocialRecord = {
        type: 'social.dai-task',
        from,
        to: p.taskId ?? to,
        status: statusMap[String(p.status ?? 'open')] ?? 'pending',
        ts,
      };
      optional(record, 'title', typeof p.title === 'string' && p.title.trim() ? p.title.trim() : undefined);
      optional(
        record,
        'spec',
        typeof (p.spec ?? p.description) === 'string'
          ? String(p.spec ?? p.description)
          : undefined,
      );
      optional(record, 'priority', typeof p.priority === 'number' ? p.priority : undefined);
      optional(record, 'tags', Array.isArray(p.tags) ? p.tags : undefined);
      optional(record, 'result', p.result);
      return record;
    }
    case 'follow':
    case 'unfollow':
    case 'block':
    case 'unblock': {
      const typeByAction = {
        follow: 'social.follow',
        unfollow: 'social.unfollow',
        block: 'social.block',
        unblock: 'social.unblock',
      } as const;
      return {
        type: typeByAction[type],
        from,
        to: p.targetDid ?? to,
        ts,
      };
    }
    case 'group-create': {
      return {
        type: 'social.group-create',
        from,
        to: p.groupId ?? to,
        policy: 'invite',
        displayName: p.title,
        ts,
      };
    }
    case 'group-invite': {
      const record: SocialRecord = {
        type: 'social.group-invite',
        from,
        to: p.inviteeDid,
        groupId: p.groupId ?? to,
        ts,
      };
      optional(record, 'inviteeDid', p.inviteeDid);
      // The app uses capitalised TeamRole values; the backend stores the
      // canonical lower-case PROJECT_ROLES set.
      optional(record, 'role', typeof p.role === 'string' ? p.role.toLowerCase() : undefined);
      optional(record, 'status', p.status ?? 'pending');
      optional(record, 'taskDescription', p.taskDescription);
      return record;
    }
    case 'group-join':
    case 'group-leave':
    case 'group-join-request': {
      return {
        type: type === 'group-join' ? 'social.group-join' : type === 'group-leave' ? 'social.group-leave' : 'social.group-request',
        from,
        to: p.groupId ?? to,
        groupId: p.groupId ?? to,
        ts,
      };
    }
    case 'post-anchor': {
      const record: SocialRecord = {
        type: 'social.post-anchor',
        from,
        to: p.cid ?? p.postId ?? to,
        ts,
      };
      optional(record, 'mime', p.mime);
      optional(record, 'text', p.text);
      optional(record, 'fileName', p.fileName);
      optional(
        record,
        'images',
        Array.isArray(p.images)
          ? p.images.filter((cid: unknown) => typeof cid === 'string' && /^[0-9a-f]{64}$/.test(cid))
          : undefined,
      );
      optional(record, 'attachmentCids', p.attachmentCids);
      optional(record, 'linkedIpId', p.linkedIpId);
      return record;
    }
    default:
      throw new Error(`Record type "${type}" has no live-backend mapping yet.`);
  }
}

/** Add the author signature over the canonical record digest. */
export async function signSocialRecord(record: SocialRecord): Promise<SocialRecord> {
  const digest = recordDigestHex(record);
  const { signature } = await signRecordDigest(digest);
  return { ...record, sig: signature, sigScheme: 'ed25519' };
}

/** IDIF-domain records go to the IDIF backend; the rest stay on dai's indexer. */
const IDIF_RECORD_TYPES = new Set([
  'social.ip-register',
  'social.ip-license',
  'social.ip-transfer',
  'social.project',
  'social.worklog',
  'social.payout',
  'social.project-application',
  'social.campaign',
  'social.campaign-update',
  'social.campaign-milestone',
  'social.pledge',
  'social.payment-request',
  'social.subscription-plan',
  'social.subscription',
  'social.kyc-attestation',
  'social.group-create',
  'social.group-invite',
]);

/** Anchor one signed record through a specific backend. */
export async function postSignedRecordTo(
  role: 'idif' | 'indexer',
  record: SocialRecord,
): Promise<{ txid: string; record: SocialRecord; status: 'pending' | 'confirmed' }> {
  const signed = await signSocialRecord(record);
  const txid = randomHex(32);
  const res = await request<{ status?: 'pending' | 'confirmed' }>(role, '/events', {
    method: 'POST',
    body: {
      txid,
      memoKey: 'social.v1',
      memoValue: JSON.stringify(signed),
      final: true,
    },
  });
  return {
    txid,
    record: signed,
    // dai's graph-indexer dev API applies synchronously; the IDIF backend
    // reports pending until a trusted confirmation.
    status: res.status ?? (role === 'indexer' ? 'confirmed' : 'pending'),
  };
}

/** Anchor one signed record through the IDIF backend or dai's graph-indexer. */
export async function postSignedRecord(record: SocialRecord): Promise<{
  txid: string;
  record: SocialRecord;
  status: 'pending' | 'confirmed';
}> {
  const role = IDIF_RECORD_TYPES.has(record.type) ? 'idif' : 'indexer';
  return postSignedRecordTo(role, record);
}

/** Anchor a project as an invite-only group plus its `social.project` metadata. */
/**
 * The group record is public (it is anchored by the social indexer). A private
 * or invite-only project must not leak its title through the group name, so
 * those groups get an opaque label; only public projects keep the title.
 */
export function projectGroupDisplayName(
  record: { visibility?: unknown },
  displayName: string,
  groupId: string,
): string {
  const visibility = String(record.visibility ?? 'private');
  if (visibility !== 'public') {
    const prefix = visibility === 'invite' ? 'Invite-only project' : 'Private project';
    return `${prefix} ${groupId.slice(0, 8)}`;
  }
  // The chain caps group display names at 64 chars; project titles allow 200.
  return displayName.trim().slice(0, 64) || 'Project';
}

export async function postProjectRecord(
  record: SocialRecord,
  displayName: string,
): Promise<{
  txid: string;
  groupId: string;
  record: SocialRecord;
  status: 'pending' | 'confirmed';
}> {
  const groupId = String(record.groupId ?? record.to);
  if (!isGroupId(groupId)) throw new Error('Invalid group id for project.');
  const groupRecord: SocialRecord = {
    type: 'social.group-create',
    from: record.from,
    to: groupId,
    policy: 'invite',
    displayName: projectGroupDisplayName(record as { visibility?: unknown }, displayName, groupId),
    ts: Date.now(),
  };
  // IDIF owns the project; dai still needs the group so team invites/joins
  // (social.group-*) continue to validate against the shared social graph.
  await postSignedRecordTo('idif', groupRecord);
  await postSignedRecordTo('indexer', groupRecord);
  const anchored = await postSignedRecord({ ...record, to: groupId, groupId });
  return { ...anchored, groupId };
}

// ── uploads ───────────────────────────────────────────────────────────────

export interface UploadedBlob {
  cid: string;
  mime: string;
  sizeBytes: number;
}

/**
 * Upload bytes through the content-gateway's server-side proxy. The proxy is
 * used (instead of a presigned MinIO PUT) so devices on networks that cannot
 * reach the object store still work — the same reason the web client falls
 * back to it.
 */
export async function uploadBlob(
  did: string,
  bytes: Uint8Array,
  mime: string,
  /** Precomputed sha256 of `bytes` (avoids re-hashing large files). */
  cidOverride?: string,
): Promise<UploadedBlob> {
  const cid = cidOverride ?? sha256Hex(bytes);
  const query = new URLSearchParams({
    did,
    cid,
    mime,
    sizeBytes: String(bytes.length),
  });
  await request('gateway', `/uploads/put?${query.toString()}`, {
    method: 'PUT',
    body: bytes,
    // The gateway streams raw octet-stream bodies; the real MIME rides in
    // the `mime` query and becomes the stored object's ContentType.
    headers: { 'content-type': 'application/octet-stream' },
    timeoutMs: 60_000,
  });
  return { cid, mime, sizeBytes: bytes.length };
}

export function blobUrl(did: string, cid: string): string {
  return `${backendUrls.gateway}/files?did=${encodeURIComponent(did)}&cid=${encodeURIComponent(cid)}`;
}

export { canonicalRecordJson, utf8 };
