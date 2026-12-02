/**
 * services/accountExport.ts
 * Pure helpers for building a user-scoped account export.
 *
 * The export is a snapshot of the records the user has a legitimate interest
 * in: records they signed, records addressed to them, records that name their
 * DID, and records for projects/campaigns they own or belong to. It never
 * includes wallet seeds, private keys, session tokens or other secrets.
 */

import type { ProjectedState } from '@/domain/projectors';
import type { SignedRecord } from '@/types/records';

export const ACCOUNT_EXPORT_SCHEMA = 'idif.account-export';
export const ACCOUNT_EXPORT_SCHEMA_VERSION = 1;

/** Preference keys that are safe to hand back to the user. */
export const ACCOUNT_EXPORT_SETTINGS_KEYS = [
  'locale',
  'smartIdEnabled',
  'autoLockMinutes',
  'showTechDetails',
  'previewEscrow',
  'filesSortKey',
  'filesViewMode',
  'riskAcknowledged',
] as const;

export type AccountExportSettingsKey =
  (typeof ACCOUNT_EXPORT_SETTINGS_KEYS)[number];

/** Payload fields that mention a DID directly. */
const DID_PAYLOAD_KEYS = [
  'authors',
  'licensee',
  'newOwner',
  'inviteeDid',
  'memberDid',
  'applicant',
  'toDid',
  'subscriber',
  'backerDid',
  'assignee',
  'createdBy',
  'did',
  'acl',
] as const;

/** Normalised key names that must never reach an export. */
const SECRET_KEYS = new Set([
  'seed',
  'seedhex',
  'privatekey',
  'secretkey',
  'mnemonic',
  'recoveryphrase',
  'pin',
  'pinhash',
  'password',
  'passwordhash',
  'walletpassword',
  'passphrase',
  'secret',
  'apikey',
  'keymaterial',
  'dek',
  'sessiontoken',
  'accesstoken',
  'refreshtoken',
  'purchasetoken',
  'authorization',
  'walletfile',
]);

export interface ExportProject {
  id: string;
  title: string;
  ownerDid: string;
  groupId?: string;
  ipId?: string;
  stage?: string;
  visibility?: string;
  validated?: boolean;
  txid?: string;
  role: 'owner' | 'member';
}

export interface AccountExportSelection {
  projects: ExportProject[];
  records: SignedRecord[];
  counts: { projects: number; records: number };
}

export interface AccountExportPayload {
  schema: typeof ACCOUNT_EXPORT_SCHEMA;
  schemaVersion: typeof ACCOUNT_EXPORT_SCHEMA_VERSION;
  exportedAt: string;
  did: string;
  profile: Record<string, unknown>;
  projects: ExportProject[];
  ledgerRecords: SignedRecord[];
  settings: Record<string, unknown>;
  /** Rows that exist only in the backend (projections, preferences, ...). */
  serverData?: unknown;
  counts: { projects: number; records: number };
  note: string;
}

export interface SelectAccountExportDataInput {
  did: string;
  records: SignedRecord[];
  state: ProjectedState;
}

export interface BuildAccountExportPayloadInput {
  did: string;
  profile: Record<string, unknown>;
  settings: Record<string, unknown>;
  selection: AccountExportSelection;
  serverData?: unknown;
  now?: Date;
}

function isSecretKey(key: string): boolean {
  return SECRET_KEYS.has(key.replace(/[_\-\s]/g, '').toLowerCase());
}

/**
 * Recursively remove secret keys from an exported value. Non-secret values
 * such as a payout `token: 'BIG'` are preserved.
 */
export function redactExportValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((entry) => redactExportValue(entry));
  }

  if (value && typeof value === 'object') {
    const safe: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (isSecretKey(key)) continue;
      safe[key] = redactExportValue(entry);
    }
    return safe;
  }

  return value;
}

function payloadReferencesDid(
  payload: SignedRecord['payload'] | undefined,
  did: string,
): boolean {
  if (!payload || typeof payload !== 'object') return false;
  const values = payload as Record<string, unknown>;

  for (const key of DID_PAYLOAD_KEYS) {
    if (!(key in values)) continue;
    const value = values[key];
    if (value === did) return true;
    if (Array.isArray(value) && value.includes(did)) return true;
  }

  return false;
}

function recordProjectId(
  record: SignedRecord,
  campaignProjectIds: Map<string, string>,
): string | null {
  if (record.type === 'project') return record.to;

  const payload = record.payload as Record<string, unknown> | undefined;
  if (!payload || typeof payload !== 'object') return null;

  if (typeof payload.projectId === 'string') return payload.projectId;

  if (typeof payload.campaignId === 'string') {
    return campaignProjectIds.get(payload.campaignId) ?? null;
  }

  return null;
}

/**
 * Select the projects and ledger records that belong to a user.
 *
 * A record is included when any of these is true:
 * - the user signed it (`from`) or it targets them (`to`);
 * - a payload field names their DID (authors, licensee, newOwner, ...);
 * - its project is owned by the user or a project they are a confirmed member of;
 * - its campaign is owned by the user or linked to one of those projects;
 * - it is a group record for one of those projects.
 */
export function selectAccountExportData({
  did,
  records,
  state,
}: SelectAccountExportDataInput): AccountExportSelection {
  const memberGroupIds = new Set(
    state.members.filter((member) => member.did === did).map((member) => member.groupId),
  );

  const projects: ExportProject[] = state.projects
    .filter(
      (project) =>
        project.ownerDid === did ||
        (Boolean(project.groupId) && memberGroupIds.has(project.groupId)),
    )
    .map((project) => ({
      id: project.id,
      title: project.title,
      ownerDid: project.ownerDid,
      groupId: project.groupId,
      ipId: project.ipId,
      stage: project.stage,
      visibility: project.visibility,
      validated: project.validated,
      txid: project.txid,
      role: project.ownerDid === did ? 'owner' : 'member',
    }));

  const projectIds = new Set(projects.map((project) => project.id));
  const groupIds = new Set(
    projects.map((project) => project.groupId).filter((groupId): groupId is string => Boolean(groupId)),
  );

  const campaignProjectIds = new Map<string, string>();
  for (const campaign of state.campaigns) {
    campaignProjectIds.set(campaign.id, campaign.projectId);
  }
  for (const record of records) {
    if (record.type !== 'campaign') continue;
    const projectId = (record.payload as { projectId?: unknown }).projectId;
    if (typeof projectId === 'string') {
      campaignProjectIds.set(record.to, projectId);
    }
  }

  const campaignIds = new Set<string>();
  for (const [campaignId, projectId] of campaignProjectIds) {
    if (projectIds.has(projectId)) campaignIds.add(campaignId);
  }
  // A campaign can be owned by the user before it is linked to a project in
  // the projection cache; keep the signed campaign record explicit.
  for (const record of records) {
    if (record.type === 'campaign' && record.from === did) {
      campaignIds.add(record.to);
    }
  }

  const selectedRecords = records.filter((record) => {
    if (record.from === did || record.to === did) return true;
    if (payloadReferencesDid(record.payload, did)) return true;

    const projectId = recordProjectId(record, campaignProjectIds);
    if (projectId && projectIds.has(projectId)) return true;

    const payload = record.payload as Record<string, unknown> | undefined;
    if (!payload || typeof payload !== 'object') return false;

    if (
      typeof payload.campaignId === 'string' &&
      campaignIds.has(payload.campaignId)
    ) {
      return true;
    }

    return (
      typeof payload.groupId === 'string' && groupIds.has(payload.groupId)
    );
  });

  return {
    projects,
    records: selectedRecords,
    counts: {
      projects: projects.length,
      records: selectedRecords.length,
    },
  };
}

function pickSafeSettings(
  settings: Record<string, unknown>,
): Record<string, unknown> {
  const safe: Record<string, unknown> = {};
  for (const key of ACCOUNT_EXPORT_SETTINGS_KEYS) {
    if (Object.prototype.hasOwnProperty.call(settings, key)) {
      safe[key] = settings[key];
    }
  }
  return safe;
}

export function buildAccountExportPayload({
  did,
  profile,
  settings,
  selection,
  serverData,
  now = new Date(),
}: BuildAccountExportPayloadInput): AccountExportPayload {
  const projects = redactExportValue(selection.projects) as ExportProject[];
  const ledgerRecords = redactExportValue(selection.records) as SignedRecord[];

  return {
    schema: ACCOUNT_EXPORT_SCHEMA,
    schemaVersion: ACCOUNT_EXPORT_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    did,
    profile: redactExportValue(profile) as Record<string, unknown>,
    projects,
    ledgerRecords,
    settings: pickSafeSettings(settings),
    ...(serverData !== undefined
      ? { serverData: redactExportValue(serverData) }
      : {}),
    counts: {
      projects: projects.length,
      records: ledgerRecords.length,
    },
    note:
      'Export created by IDIF app. Does not include secrets, recovery phrases, private keys or session tokens.',
  };
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function sanitizeFileSegment(value: string): string {
  return value
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '');
}

/** A deterministic, order-friendly filename for the downloaded export. */
export function accountExportFileName(did: string, now: Date = new Date()): string {
  const suffix = sanitizeFileSegment(did.split(':').pop() ?? '') || 'account';
  const timestamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(
    now.getUTCDate(),
  )}-${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}`;
  return `idif-export-${suffix}-${timestamp}.json`;
}
