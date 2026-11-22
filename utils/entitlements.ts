/**
 * utils/entitlements.ts
 * Derive feature entitlements from the active subscription record.
 * Deliberately free of React/RN imports so it works in tests and workers.
 */

import type { SignedRecord } from '@/types/records';
import { PLANS, FREE_PLAN, type PlanDefinition } from '@/constants/config';
import { now as getClockNow } from '@/utils/clock';

export interface Entitlements {
  plan: PlanDefinition;
  tier: string;
  storageQuotaGb: number;
  canCreateCampaign: boolean;
  premiumMatching: boolean;
  isActive: boolean;
  isExpired: boolean;
  periodEnd: string | null;
}

const FREE_ENTITLEMENTS: Entitlements = {
  plan: FREE_PLAN,
  tier: 'Free',
  storageQuotaGb: FREE_PLAN.storageQuotaGb,
  canCreateCampaign: FREE_PLAN.canCreateCampaign,
  premiumMatching: FREE_PLAN.premiumMatching,
  isActive: false,
  isExpired: false,
  periodEnd: null,
};

/**
 * @param subscriptions – all confirmed subscription records
 * @param forDidOrNow   – either user DID string, or numeric timestamp override
 * @param nowOverride   – numeric timestamp override if forDidOrNow was a DID
 */
export function getEntitlements(
  subscriptions: SignedRecord<'subscription'>[],
  forDidOrNow?: string | number,
  nowOverride?: number
): Entitlements {
  let targetDid: string | null = null;
  let currentTime: number = typeof forDidOrNow === 'number' ? forDidOrNow : nowOverride ?? getClockNow();

  if (typeof forDidOrNow === 'string') {
    targetDid = forDidOrNow;
  }

  const userSubs = targetDid
    ? subscriptions.filter(
        (r) =>
          r.payload.subscriber === targetDid ||
          r.from === targetDid ||
          (r.payload as any).forDid === targetDid
      )
    : subscriptions;

  // Find the most-recently-started active subscription that hasn't expired
  const sorted = [...userSubs].sort((a, b) => b.ts.localeCompare(a.ts));

  const active = sorted.find(
    (r) =>
      r.payload.status === 'active' &&
      Date.parse(r.payload.periodEnd) > currentTime
  );

  const hasExpiredSub = sorted.some(
    (r) => Date.parse(r.payload.periodEnd) <= currentTime
  );

  if (!active) {
    return {
      ...FREE_ENTITLEMENTS,
      isExpired: hasExpiredSub,
    };
  }

  const tier = active.payload.tier;
  const plan = PLANS[tier] ?? FREE_PLAN;

  return {
    plan,
    tier: plan.name,
    storageQuotaGb: plan.storageQuotaGb,
    canCreateCampaign: plan.canCreateCampaign,
    premiumMatching: plan.premiumMatching,
    isActive: true,
    isExpired: false,
    periodEnd: active.payload.periodEnd,
  };
}

/** Compute the next periodEnd given billing type and optional current active end */
export function nextPeriodEnd(
  billing: 'monthly' | 'yearly',
  currentPeriodEnd?: string | null,
  nowTime?: number
): string {
  const currentNow = nowTime ?? getClockNow();
  const base = currentPeriodEnd && Date.parse(currentPeriodEnd) > currentNow
    ? Date.parse(currentPeriodEnd)
    : currentNow;
  const days = billing === 'yearly' ? 365 : 30;
  return new Date(base + days * 86_400_000).toISOString();
}
