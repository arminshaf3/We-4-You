import { SubscriptionPlan } from '../types';

/**
 * Sri Lanka billing rules.
 * Monthly: 5 LKR per day, billed as 30 days = LKR 150.
 * Annual: 4 LKR per day, 365 days = LKR 1,460, with a first-month-free offer and multi-child discounts.
 * Payment has a 3-month grace period, and annual plans do not receive renewal reminders.
 */
export const MONTHLY_PLAN_ID = 'plan_monthly';
export const ANNUAL_PLAN_ID = 'plan_annual';

export const MONTHLY_DAILY_RATE = 5;
export const ANNUAL_DAILY_RATE = 4;
export const MONTHLY_PRICE = MONTHLY_DAILY_RATE * 30;
export const ANNUAL_PRICE = ANNUAL_DAILY_RATE * 365;
export const GRACE_PERIOD_MONTHS = 3;

export const SRI_LANKA_PLANS: SubscriptionPlan[] = [
  {
    id: MONTHLY_PLAN_ID,
    name: 'Monthly Plan',
    durationMonths: 1,
    priceAmount: MONTHLY_PRICE,
    priceFormatted: `LKR ${MONTHLY_PRICE.toFixed(2)} / month`,
    currency: 'LKR',
    description: `LKR ${MONTHLY_DAILY_RATE} per day, billed monthly (LKR ${MONTHLY_PRICE} for 30 days). Includes a ${GRACE_PERIOD_MONTHS}-month payment grace period with no service cut-off during that period.`,
    isActive: true,
    isProvisional: false,
    features: [
      `LKR ${MONTHLY_DAILY_RATE} per day`,
      'Office contact service for the registered wearer',
      `${GRACE_PERIOD_MONTHS}-month payment grace period with no service cut-off`,
      'Each band is for one person only',
    ],
  },
  {
    id: ANNUAL_PLAN_ID,
    name: 'Annual Plan',
    durationMonths: 12,
    priceAmount: ANNUAL_PRICE,
    priceFormatted: `LKR ${ANNUAL_PRICE.toLocaleString('en-LK', { minimumFractionDigits: 2 })} / year`,
    currency: 'LKR',
    description: `LKR ${ANNUAL_DAILY_RATE} per day (LKR ${ANNUAL_PRICE.toLocaleString('en-LK')} for 365 days). The annual plan includes a first-month-free offer and multi-child discounts. There is a ${GRACE_PERIOD_MONTHS}-month payment grace period, and annual plans do not receive renewal reminders.`,
    isActive: true,
    isProvisional: false,
    features: [
      `LKR ${ANNUAL_DAILY_RATE} per day`,
      'First-month-free annual offer',
      'Multi-child discounts available',
      `${GRACE_PERIOD_MONTHS}-month payment grace period with no service cut-off`,
      'No annual renewal reminders',
      'Each band is for one person only',
    ],
  },
];

/** Replace stored plan prices with the Sri Lanka monthly and annual plans. */
export function applySriLankaPlans(_plans: SubscriptionPlan[]): SubscriptionPlan[] {
  return SRI_LANKA_PLANS.map((plan) => ({ ...plan, features: [...plan.features] }));
}

export function sriLankaPlanAmount(plan: { id?: string; duration_months?: number; durationMonths?: number }): number | null {
  const id = String(plan.id || '');
  const months = Number(plan.duration_months ?? plan.durationMonths ?? 0);
  if (id === MONTHLY_PLAN_ID || months === 1) return MONTHLY_PRICE;
  if (id === ANNUAL_PLAN_ID || id === 'PLAN-ANNUAL' || months === 12) return ANNUAL_PRICE;
  return null;
}
