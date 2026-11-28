/**
 * Chain-anchor payload policy.
 *
 * L1-SOCIAL is public. The raw IDIF record can contain private project text,
 * backer identity, payout amounts, invoices and KYC subjects, so the relay must
 * not publish every accepted record verbatim. Public records are anchored in
 * full; private ones are reduced to a signed commitment envelope. Anonymous
 * pledges are not published at all (they would leak the backer DID).
 *
 * The commitment is `recordDigestHex(record)` — the same canonical digest the
 * author signed (sig/sigScheme stripped). The envelope carries the author DID,
 * target, timestamp and original signature so a holder of the full record can
 * prove it later; the payload itself stays off-chain.
 */
import { recordDigestHex, type SocialRecord } from './records.ts';

/** Records whose every field is already part of the public product surface. */
const PUBLIC_RECORD_TYPES = new Set([
  'social.ip-register',
  'social.ip-transfer',
  'social.campaign',
  'social.campaign-update',
  'social.campaign-milestone',
  'social.group-create',
]);

export interface AnchorPayload {
  /** `null` means "do not publish this record on chain". */
  record: SocialRecord | null;
  /** Human-readable reason for a commitment or a skip (stored in the DB). */
  reason?: string;
}

export function anchorPayload(record: SocialRecord): AnchorPayload {
  if (record.type === 'social.pledge' && record.anon === true) {
    return { record: null, reason: 'anonymous pledge: not published on chain' };
  }
  if (record.type === 'social.project' && record.visibility === 'public') {
    return { record };
  }
  if (PUBLIC_RECORD_TYPES.has(record.type)) {
    return { record };
  }
  return {
    record: commitmentEnvelope(record),
    reason: `${record.type}: committed, payload stays off-chain`,
  };
}

export function commitmentEnvelope(record: SocialRecord): SocialRecord {
  return {
    type: 'social.anchor',
    from: record.from,
    to: record.to,
    ts: record.ts,
    recordType: record.type,
    commitment: recordDigestHex(record),
    ...(record.sig ? { sig: record.sig } : {}),
    ...(record.sigScheme ? { sigScheme: record.sigScheme } : {}),
  };
}
