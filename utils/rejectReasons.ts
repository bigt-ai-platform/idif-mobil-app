/**
 * utils/rejectReasons.ts
 * Single source of truth for rejected ledger record reasons.
 * Maps rejection codes/reasons to localized, human-friendly explanations.
 */

export interface RejectReasonInfo {
  code: string;
  titleKey: string;
  descKey: string;
}

export const REJECT_REASONS: Record<string, RejectReasonInfo> = {
  insufficient_funds: {
    code: 'insufficient_funds',
    titleKey: 'rejectReasons.insufficientFundsTitle',
    descKey: 'rejectReasons.insufficientFundsDesc',
  },
  invalid_signature: {
    code: 'invalid_signature',
    titleKey: 'rejectReasons.invalidSignatureTitle',
    descKey: 'rejectReasons.invalidSignatureDesc',
  },
  unauthorized: {
    code: 'unauthorized',
    titleKey: 'rejectReasons.unauthorizedTitle',
    descKey: 'rejectReasons.unauthorizedDesc',
  },
  expired_deadline: {
    code: 'expired_deadline',
    titleKey: 'rejectReasons.expiredDeadlineTitle',
    descKey: 'rejectReasons.expiredDeadlineDesc',
  },
  duplicate_record: {
    code: 'duplicate_record',
    titleKey: 'rejectReasons.duplicateRecordTitle',
    descKey: 'rejectReasons.duplicateRecordDesc',
  },
  milestone_incomplete: {
    code: 'milestone_incomplete',
    titleKey: 'rejectReasons.milestoneIncompleteTitle',
    descKey: 'rejectReasons.milestoneIncompleteDesc',
  },
  unsupported_jurisdiction: {
    code: 'unsupported_jurisdiction',
    titleKey: 'rejectReasons.unsupportedJurisdictionTitle',
    descKey: 'rejectReasons.unsupportedJurisdictionDesc',
  },
  kyc_required: {
    code: 'kyc_required',
    titleKey: 'rejectReasons.kycRequiredTitle',
    descKey: 'rejectReasons.kycRequiredDesc',
  },
  schema_validation_failed: {
    code: 'schema_validation_failed',
    titleKey: 'rejectReasons.schemaValidationFailedTitle',
    descKey: 'rejectReasons.schemaValidationFailedDesc',
  },
  default: {
    code: 'default',
    titleKey: 'rejectReasons.defaultTitle',
    descKey: 'rejectReasons.defaultDesc',
  },
};

/**
 * Normalizes any raw error message or rejection reason into a known key.
 */
export function getRejectReasonInfo(rawReason?: string | null): RejectReasonInfo {
  if (!rawReason) return REJECT_REASONS.default;

  const lower = rawReason.toLowerCase();
  if (lower.includes('fund') || lower.includes('balance')) return REJECT_REASONS.insufficient_funds;
  if (lower.includes('signature') || lower.includes('sig')) return REJECT_REASONS.invalid_signature;
  if (lower.includes('unauthorized') || lower.includes('permission') || lower.includes('forbidden')) return REJECT_REASONS.unauthorized;
  if (lower.includes('deadline') || lower.includes('expired')) return REJECT_REASONS.expired_deadline;
  if (lower.includes('duplicate') || lower.includes('already exists')) return REJECT_REASONS.duplicate_record;
  if (lower.includes('milestone')) return REJECT_REASONS.milestone_incomplete;
  if (lower.includes('jurisdiction')) return REJECT_REASONS.unsupported_jurisdiction;
  if (lower.includes('kyc') || lower.includes('identity')) return REJECT_REASONS.kyc_required;
  if (lower.includes('validation') || lower.includes('schema') || lower.includes('invalid')) return REJECT_REASONS.schema_validation_failed;

  return REJECT_REASONS.default;
}
