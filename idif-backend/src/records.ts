/**
 * IDIF record schema, validation and author-signature verification.
 *
 * Kept in the IDIF backend so the IDIF domain no longer depends on dai's
 * graph-indexer `RECORD_TYPES` list. The signing format is byte-compatible
 * with the mobile client (`services/backend/did.ts`) and dai's
 * `@dai/core/record-sig`: Ed25519 over sha256(canonical JSON).
 */
import { createHash } from 'node:crypto';
import { ed25519 } from '@noble/curves/ed25519.js';

export const IDIF_RECORD_TYPES = [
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
  // Project creation is a group + metadata; the group record establishes the
  // owner/membership before the project row arrives.
  'social.group-create',
  // Invitations are signed by the inviter (pending) and by the invitee
  // (accepted/declined) so membership can be projected from the IDIF backend.
  'social.group-invite',
] as const;

export type IdifRecordType = (typeof IDIF_RECORD_TYPES)[number];
const IDIF_TYPES = new Set<string>(IDIF_RECORD_TYPES);

export const IP_KINDS = ['patent', 'copyright', 'trademark', 'tradesecret', 'design'] as const;
export const IP_LICENSE_STATUSES = ['active', 'revoked', 'expired'] as const;
export const PROJECT_ROLES = ['owner', 'maintainer', 'contributor', 'viewer'] as const;
export const PROJECT_APPLICATION_STATUSES = ['applied', 'accepted', 'declined', 'withdrawn'] as const;
export const CAMPAIGN_MODELS = ['free', 'reward', 'public-equity', 'private-equity'] as const;
export const CAMPAIGN_STATUSES = ['open', 'closed', 'cancelled'] as const;
export const CAMPAIGN_MILESTONE_STATUSES = ['reached', 'approved', 'released', 'refunded'] as const;
export const PLEDGE_STATUSES = ['pending', 'settled', 'refunded'] as const;

export interface SocialRecord {
  type: string;
  from: string;
  to: string;
  ts: number;
  sig?: string;
  sigScheme?: string;
  [key: string]: unknown;
}

const BASE58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const CID_RE = /^[0-9a-f]{64}$/;
const HEX64 = /^[0-9a-f]{64}$/i;
const GROUP_ID_RE = /^[0-9a-f]{64}$/;

export function sha256Hex(value: string | Uint8Array): string {
  return createHash('sha256').update(value).digest('hex');
}

export function hashDid(did: string): string {
  return sha256Hex(did);
}

function base58Decode(value: string): Uint8Array {
  let zeros = 0;
  while (zeros < value.length && value[zeros] === '1') zeros += 1;
  const bytes: number[] = [];
  for (let i = zeros; i < value.length; i += 1) {
    const digit = BASE58.indexOf(value[i]);
    if (digit < 0) throw new Error('invalid base58');
    let carry = digit;
    for (let j = 0; j < bytes.length; j += 1) {
      carry += bytes[j] * 58;
      bytes[j] = carry & 0xff;
      carry >>= 8;
    }
    while (carry > 0) {
      bytes.push(carry & 0xff);
      carry >>= 8;
    }
  }
  const out = new Uint8Array(zeros + bytes.length);
  for (let i = 0; i < bytes.length; i += 1) out[out.length - 1 - i] = bytes[i];
  return out;
}

/** Ed25519 did:key → 32-byte public key. */
export function publicKeyFromDid(did: string): Uint8Array {
  if (!did.startsWith('did:key:z')) throw new Error('unsupported did');
  const bytes = base58Decode(did.slice('did:key:z'.length));
  // multicodec ed25519-pub = 0xed, varint-encoded as [0xed, 0x01]
  if (bytes.length !== 34 || bytes[0] !== 0xed || bytes[1] !== 0x01) {
    throw new Error('unsupported did key type');
  }
  return bytes.slice(2);
}

export function isValidDid(did: unknown): did is string {
  if (typeof did !== 'string') return false;
  try {
    publicKeyFromDid(did);
    return true;
  } catch {
    return false;
  }
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) {
      if (key === 'sig' || key === 'sigScheme') continue;
      out[key] = canonicalize((value as Record<string, unknown>)[key]);
    }
    return out;
  }
  return value;
}

export function canonicalRecordJson(record: SocialRecord): string {
  return JSON.stringify(canonicalize(record));
}

export function recordDigestHex(record: SocialRecord): string {
  return sha256Hex(canonicalRecordJson(record));
}

export function verifyRecordSignature(record: SocialRecord): boolean {
  if (typeof record.sig !== 'string' || !record.sig) return false;
  if (record.sigScheme !== undefined && record.sigScheme !== 'ed25519') return false;
  try {
    const signature = Uint8Array.from(Buffer.from(record.sig, 'hex'));
    const digest = Uint8Array.from(Buffer.from(recordDigestHex(record), 'hex'));
    return ed25519.verify(signature, digest, publicKeyFromDid(record.from));
  } catch {
    return false;
  }
}

/** Verify an arbitrary message signature (used for push registration). */
export function verifyMessageSignature(
  did: string,
  message: string,
  signatureHex: string,
): boolean {
  try {
    const signature = Uint8Array.from(Buffer.from(signatureHex, 'hex'));
    const digest = Uint8Array.from(Buffer.from(sha256Hex(message), 'hex'));
    return ed25519.verify(signature, digest, publicKeyFromDid(did));
  } catch {
    return false;
  }
}

function optionalCid(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === 'string' && CID_RE.test(value));
}

function stringWithin(value: unknown, min: number, max: number): boolean {
  return typeof value === 'string' && value.trim().length >= min && value.length <= max;
}

function numberIn(value: unknown, min: number, max: number): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

export interface ChainEvent {
  txid: string;
  memoKey: string;
  memoValue: string;
  final?: boolean;
}

export type ValidationResult =
  | { ok: true; record: SocialRecord; final: boolean }
  | { ok: false; error: string };

/** Validate one dev-API event and its author signature. */
export function validateEvent(event: ChainEvent): ValidationResult {
  if (!event || typeof event.txid !== 'string' || !HEX64.test(event.txid)) {
    return { ok: false, error: 'invalid txid (64-hex)' };
  }
  if (event.memoKey !== 'social.v1') return { ok: false, error: 'unknown memo key' };
  let parsed: unknown;
  try {
    parsed = JSON.parse(event.memoValue ?? '');
  } catch {
    return { ok: false, error: 'memo value not json' };
  }
  const record = parsed as SocialRecord;
  if (!record || typeof record !== 'object') return { ok: false, error: 'record must be an object' };
  if (typeof record.type !== 'string' || !IDIF_TYPES.has(record.type)) {
    return { ok: false, error: `unsupported IDIF record type (${record.type ?? 'missing'})` };
  }
  if (!isValidDid(record.from)) return { ok: false, error: 'invalid from did (ed25519 did:key)' };
  if (typeof record.to !== 'string' || record.to.length === 0 || record.to.length > 256) {
    return { ok: false, error: 'invalid to target' };
  }
  if (typeof record.ts !== 'number' || !Number.isFinite(record.ts) || record.ts <= 0) {
    return { ok: false, error: 'invalid ts (ms epoch)' };
  }
  if (!verifyRecordSignature(record)) {
    return { ok: false, error: 'missing or invalid author signature' };
  }
  const shape = validateShape(record);
  if (!shape.ok) return shape;
  return { ok: true, record, final: event.final !== false };
}

function validateShape(r: SocialRecord): { ok: true } | { ok: false; error: string } {
  switch (r.type) {
    case 'social.ip-register': {
      if (!stringWithin(r.title, 1, 200)) return { ok: false, error: 'invalid IP title (1..200)' };
      if (!(IP_KINDS as readonly string[]).includes(String(r.ipKind))) {
        return { ok: false, error: `invalid IP kind (${IP_KINDS.join('|')})` };
      }
      if (!optionalCid(r.docCid) || !optionalCid(r.abstractCid)) {
        return { ok: false, error: 'invalid docCid/abstractCid (64-hex)' };
      }
      if (r.docHash !== undefined && !HEX64.test(String(r.docHash))) {
        return { ok: false, error: 'invalid docHash (64-hex)' };
      }
      if (r.authors !== undefined) {
        if (
          !Array.isArray(r.authors) ||
          r.authors.length > 32 ||
          !r.authors.every((did) => isValidDid(did))
        ) {
          return { ok: false, error: 'invalid authors (<=32 did:key)' };
        }
      }
      if (r.jurisdictions !== undefined) {
        if (
          !Array.isArray(r.jurisdictions) ||
          r.jurisdictions.length > 64 ||
          !r.jurisdictions.every((j) => typeof j === 'string' && j.length >= 2 && j.length <= 8)
        ) {
          return { ok: false, error: 'invalid jurisdictions' };
        }
      }
      if (r.license !== undefined && !stringWithin(r.license, 0, 64)) {
        return { ok: false, error: 'invalid license (<=64)' };
      }
      return { ok: true };
    }
    case 'social.ip-license': {
      if (!isValidDid(r.licensee)) return { ok: false, error: 'invalid licensee did' };
      if (!optionalCid(r.termsCid)) return { ok: false, error: 'invalid termsCid' };
      if (r.royalty !== undefined && !numberIn(r.royalty, 0, 100)) {
        return { ok: false, error: 'invalid royalty (0..100)' };
      }
      if (r.exclusive !== undefined && typeof r.exclusive !== 'boolean') {
        return { ok: false, error: 'invalid exclusive flag' };
      }
      if (r.scope !== undefined && !stringWithin(r.scope, 0, 256)) {
        return { ok: false, error: 'invalid scope (<=256)' };
      }
      if (r.status !== undefined && !(IP_LICENSE_STATUSES as readonly string[]).includes(String(r.status))) {
        return { ok: false, error: 'invalid license status' };
      }
      return { ok: true };
    }
    case 'social.ip-transfer': {
      if (!isValidDid(r.newOwner)) return { ok: false, error: 'invalid newOwner did' };
      return { ok: true };
    }
    case 'social.project': {
      if (!stringWithin(r.title, 1, 200)) return { ok: false, error: 'invalid project title (1..200)' };
      if (r.stage !== undefined && !stringWithin(r.stage, 0, 64)) {
        return { ok: false, error: 'invalid project stage (<=64)' };
      }
      if (!optionalCid(r.summaryCid)) return { ok: false, error: 'invalid summaryCid' };
      if (r.ipId !== undefined && !stringWithin(r.ipId, 1, 128)) {
        return { ok: false, error: 'invalid ipId' };
      }
      if (r.roles !== undefined) {
        if (!r.roles || typeof r.roles !== 'object' || Array.isArray(r.roles)) {
          return { ok: false, error: 'invalid project roles' };
        }
        for (const [did, role] of Object.entries(r.roles)) {
          if (!isValidDid(did) || !(PROJECT_ROLES as readonly string[]).includes(String(role))) {
            return { ok: false, error: 'invalid project role entry' };
          }
        }
      }
      return { ok: true };
    }
    case 'social.group-invite': {
      const groupId = String(r.groupId ?? '');
      if (!/^[0-9a-f]{64}$/.test(groupId)) return { ok: false, error: 'invalid group id' };
      if (!isValidDid(r.inviteeDid ?? r.to)) {
        return { ok: false, error: 'invalid invitee did' };
      }
      if (!(PROJECT_ROLES as readonly string[]).includes(String(r.role))) {
        return { ok: false, error: `invalid invite role (${PROJECT_ROLES.join('|')})` };
      }
      if (!['pending', 'accepted', 'declined'].includes(String(r.status))) {
        return { ok: false, error: 'invalid invite status' };
      }
      if (r.taskDescription !== undefined && !stringWithin(r.taskDescription, 0, 500)) {
        return { ok: false, error: 'invalid invite task description (<=500)' };
      }
      return { ok: true };
    }
    case 'social.project-application': {
      const status = String(r.status ?? 'applied');
      if (!(PROJECT_APPLICATION_STATUSES as readonly string[]).includes(status)) {
        return { ok: false, error: 'invalid application status' };
      }
      if (!isValidDid(r.toDid)) return { ok: false, error: 'invalid applicant did' };
      if (r.applyRole !== undefined && !(PROJECT_ROLES as readonly string[]).includes(String(r.applyRole))) {
        return { ok: false, error: 'invalid application role' };
      }
      if (r.description !== undefined && !stringWithin(r.description, 0, 1000)) {
        return { ok: false, error: 'invalid application description (<=1000)' };
      }
      if (status === 'applied' && r.toDid !== r.from) {
        return { ok: false, error: 'application must target the applicant' };
      }
      return { ok: true };
    }
    case 'social.worklog': {
      if (!numberIn(r.hours, 0.01, 1000)) return { ok: false, error: 'invalid hours (0..1000)' };
      if (r.description !== undefined && !stringWithin(r.description, 0, 2000)) {
        return { ok: false, error: 'invalid worklog description (<=2000)' };
      }
      for (const key of ['periodStart', 'periodEnd'] as const) {
        const value = r[key];
        if (value !== undefined && (typeof value !== 'string' || Number.isNaN(Date.parse(value)))) {
          return { ok: false, error: 'invalid worklog period' };
        }
      }
      if (r.status !== undefined && !stringWithin(r.status, 1, 32)) {
        return { ok: false, error: 'invalid worklog status' };
      }
      return { ok: true };
    }
    case 'social.payout': {
      if (r.status === 'settled') return { ok: false, error: 'payout status is derived by the verifier' };
      if (!isValidDid(r.toDid)) return { ok: false, error: 'invalid payee did' };
      if (!numberIn(r.amount, 0, 1e12)) return { ok: false, error: 'invalid payout amount' };
      if (r.currency !== undefined && !stringWithin(r.currency, 1, 8)) {
        return { ok: false, error: 'invalid payout currency' };
      }
      if (r.worklogIds !== undefined) {
        if (!Array.isArray(r.worklogIds) || !r.worklogIds.every((id) => typeof id === 'string')) {
          return { ok: false, error: 'invalid worklogIds' };
        }
      }
      return { ok: true };
    }
    case 'social.payment-request': {
      if (!numberIn(r.amount, 0.01, 1e12)) return { ok: false, error: 'invalid invoice amount' };
      if (r.currency !== undefined && !stringWithin(r.currency, 1, 8)) {
        return { ok: false, error: 'invalid currency' };
      }
      if (r.description !== undefined && !stringWithin(r.description, 0, 500)) {
        return { ok: false, error: 'invalid description' };
      }
      if (r.due !== undefined && (typeof r.due !== 'string' || Number.isNaN(Date.parse(r.due)))) {
        return { ok: false, error: 'invalid due date' };
      }
      return { ok: true };
    }
    case 'social.subscription-plan': {
      if (!stringWithin(r.tier, 1, 32)) return { ok: false, error: 'invalid plan tier' };
      if (!numberIn(r.priceMonthly, 0, 1e12)) return { ok: false, error: 'invalid priceMonthly' };
      if (r.priceYearly !== undefined && r.priceYearly !== null && !numberIn(r.priceYearly, 0, 1e12)) {
        return { ok: false, error: 'invalid priceYearly' };
      }
      if (r.currency !== undefined && !stringWithin(r.currency, 1, 8)) {
        return { ok: false, error: 'invalid currency' };
      }
      return { ok: true };
    }
    case 'social.subscription': {
      if (r.periodEnd !== undefined && (typeof r.periodEnd !== 'string' || Number.isNaN(Date.parse(r.periodEnd)))) {
        return { ok: false, error: 'invalid periodEnd' };
      }
      if (r.status !== undefined && !stringWithin(r.status, 1, 32)) {
        return { ok: false, error: 'invalid subscription status' };
      }
      return { ok: true };
    }
    case 'social.kyc-attestation': {
      if (r.to !== r.from) return { ok: false, error: 'kyc-attestation must target the signer' };
      if (!stringWithin(r.tier, 1, 32)) return { ok: false, error: 'invalid kyc tier' };
      if (!stringWithin(r.issuer, 1, 128)) return { ok: false, error: 'invalid kyc issuer' };
      if (!numberIn(r.expiresAt, 1, Number.MAX_SAFE_INTEGER)) {
        return { ok: false, error: 'invalid kyc expiresAt' };
      }
      if (typeof r.attestationHash !== 'string' || !CID_RE.test(r.attestationHash)) {
        return { ok: false, error: 'invalid attestationHash' };
      }
      return { ok: true };
    }
    case 'social.campaign': {
      if (!stringWithin(r.title, 1, 200)) return { ok: false, error: 'invalid campaign title' };
      if (!(CAMPAIGN_MODELS as readonly string[]).includes(String(r.campaignModel))) {
        return { ok: false, error: 'invalid campaign model' };
      }
      if (!numberIn(r.goal, 0, 1e12)) return { ok: false, error: 'invalid campaign goal' };
      if (r.currency !== undefined && !stringWithin(r.currency, 1, 8)) {
        return { ok: false, error: 'invalid currency' };
      }
      if (r.deadline !== undefined && !numberIn(r.deadline, 1, Number.MAX_SAFE_INTEGER)) {
        return { ok: false, error: 'invalid deadline' };
      }
      if (r.valueUsd !== undefined && !numberIn(r.valueUsd, 0, 1e12)) {
        return { ok: false, error: 'invalid valueUsd' };
      }
      if (r.tokenId !== undefined && !stringWithin(r.tokenId, 1, 128)) {
        return { ok: false, error: 'invalid tokenId' };
      }
      if (r.groupId !== undefined && !GROUP_ID_RE.test(String(r.groupId))) {
        return { ok: false, error: 'invalid groupId' };
      }
      if (!optionalCid(r.summaryCid)) return { ok: false, error: 'invalid summaryCid' };
      if (r.ipId !== undefined && !stringWithin(r.ipId, 1, 128)) {
        return { ok: false, error: 'invalid ipId' };
      }
      return { ok: true };
    }
    case 'social.campaign-update': {
      if (!stringWithin(r.body, 1, 10000)) return { ok: false, error: 'invalid campaign update body' };
      if (!optionalCid(r.cid)) return { ok: false, error: 'invalid cid' };
      if (r.status !== undefined && !(CAMPAIGN_STATUSES as readonly string[]).includes(String(r.status))) {
        return { ok: false, error: 'invalid campaign status' };
      }
      return { ok: true };
    }
    case 'social.campaign-milestone': {
      if (!Number.isInteger(r.index) || (r.index as number) < 0 || (r.index as number) > 100) {
        return { ok: false, error: 'invalid milestone index' };
      }
      if (!stringWithin(r.title, 1, 200)) return { ok: false, error: 'invalid milestone title' };
      if (!numberIn(r.amount, 0, 1e12)) return { ok: false, error: 'invalid milestone amount' };
      if (r.currency !== undefined && !stringWithin(r.currency, 1, 8)) {
        return { ok: false, error: 'invalid currency' };
      }
      if (r.status !== undefined && !(CAMPAIGN_MILESTONE_STATUSES as readonly string[]).includes(String(r.status))) {
        return { ok: false, error: 'invalid milestone status' };
      }
      if (!optionalCid(r.evidenceCid)) return { ok: false, error: 'invalid evidenceCid' };
      return { ok: true };
    }
    case 'social.pledge': {
      if (!numberIn(r.amount, 0.01, 1e12)) return { ok: false, error: 'invalid pledge amount' };
      if (r.currency !== undefined && !stringWithin(r.currency, 1, 8)) {
        return { ok: false, error: 'invalid currency' };
      }
      if (r.anon !== undefined && typeof r.anon !== 'boolean') {
        return { ok: false, error: 'invalid anon flag' };
      }
      if (r.status !== undefined && String(r.status) !== 'pending') {
        return { ok: false, error: 'pledge status is derived by the verifier' };
      }
      return { ok: true };
    }
    case 'social.group-create': {
      if (!GROUP_ID_RE.test(r.to)) return { ok: false, error: 'invalid group id' };
      if (r.policy !== undefined && r.policy !== 'open' && r.policy !== 'invite') {
        return { ok: false, error: 'invalid group policy' };
      }
      if (!stringWithin(r.displayName, 1, 64)) {
        return { ok: false, error: 'invalid group displayName (1..64)' };
      }
      return { ok: true };
    }
    default:
      return { ok: false, error: `unsupported IDIF record type (${r.type})` };
  }
}
