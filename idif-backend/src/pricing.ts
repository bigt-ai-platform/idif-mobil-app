// Platform catalogue used by the BIG checkout and the receipt verifier.
export const MONTHLY_USD = { Student: 0, Freelancer: 19, Creator: 49, Institution: 149, Business: 250 } as const;
export const USD_PER_BIG = 0.5;
export const YEARLY_DISCOUNT_PERCENT = 10;
export type BillingPeriod = 'monthly' | 'yearly';

export function annualUsd(monthly: number): number {
  return Math.round(monthly * 12 * (1 - YEARLY_DISCOUNT_PERCENT / 100));
}

export function platformPriceBig(id: string, period: BillingPeriod): number | undefined {
  if (!Object.hasOwn(MONTHLY_USD, id)) return undefined;
  const monthly = MONTHLY_USD[id as keyof typeof MONTHLY_USD];
  return Math.round((period === 'yearly' ? annualUsd(monthly) : monthly) / USD_PER_BIG);
}
