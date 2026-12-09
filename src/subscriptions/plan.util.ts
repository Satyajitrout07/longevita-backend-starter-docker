import { Prisma } from '@prisma/client';

/** Seeded by the subscription migration. New members join this plan. */
export const STARTER_PLAN_CODE = 'standard';

export const BILLING_PERIODS = ['monthly', 'annual'] as const;
export type BillingPeriod = (typeof BILLING_PERIODS)[number];

/** The diagram stores benefits as JSON. The API always returns a list of strings. */
export function readFeatures(value: Prisma.JsonValue): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter((item): item is string => typeof item === 'string');
}

export function addBillingPeriod(from: Date, period: BillingPeriod): Date {
  const next = new Date(from);
  if (period === 'monthly') {
    next.setMonth(next.getMonth() + 1);
  } else {
    next.setFullYear(next.getFullYear() + 1);
  }
  return next;
}

export function priceForPeriod(
  plan: { priceMonthly: number; priceAnnual: number },
  period: BillingPeriod,
): number {
  return period === 'monthly' ? plan.priceMonthly : plan.priceAnnual;
}
