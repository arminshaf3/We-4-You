// Sri Lanka plan prices charged by PayHere. Keep in sync with src/content/billing.ts.
export const MONTHLY_PLAN = {
  id: 'plan_monthly',
  name: 'Monthly Plan',
  duration_months: 1,
  price: 150,
  price_formatted: 'LKR 150.00 / month',
  currency: 'LKR',
  description: 'LKR 5 per day, billed monthly (LKR 150 for 30 days). Includes a 3-month payment grace period with no service cut-off during that period.',
  features: ['LKR 5 per day', 'Office contact service for the registered wearer', '3-month payment grace period with no service cut-off', 'Each band is for one person only'],
  is_active: true,
  is_provisional: false,
};

export const ANNUAL_PLAN = {
  id: 'plan_annual',
  name: 'Annual Plan',
  duration_months: 12,
  price: 1460,
  price_formatted: 'LKR 1,460.00 / year',
  currency: 'LKR',
  description: 'LKR 4 per day (LKR 1,460 for 365 days). Includes a first-month-free annual offer and multi-child discounts. There is a 3-month payment grace period, and annual plans do not receive renewal reminders.',
  features: ['LKR 4 per day', 'First-month-free annual offer', 'Multi-child discounts available', '3-month payment grace period with no service cut-off', 'No annual renewal reminders', 'Each band is for one person only'],
  is_active: true,
  is_provisional: false,
};

export function officialPlan(planId) {
  if (planId === MONTHLY_PLAN.id) return MONTHLY_PLAN;
  if (planId === ANNUAL_PLAN.id || planId === 'PLAN-ANNUAL') return ANNUAL_PLAN;
  return null;
}
