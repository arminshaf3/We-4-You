export function formatMoney(amount: number, currency = 'LKR'): string {
  const value = Number(amount || 0).toLocaleString('en-LK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  if (currency === 'USD') return `$${value}`;
  if (currency === 'LKR') return `LKR ${value}`;
  return `${currency} ${value}`;
}

export function planPeriodLabel(durationMonths: number): string {
  if (durationMonths === 12) return 'year';
  if (durationMonths > 0 && durationMonths % 12 === 0) {
    const years = durationMonths / 12;
    return years === 1 ? 'year' : `${years} years`;
  }
  if (durationMonths === 1) return 'month';
  return `${durationMonths} months`;
}

export function formatPlanPrice(plan: {
  priceAmount: number;
  durationMonths: number;
  currency?: string;
}): string {
  return `${formatMoney(plan.priceAmount, plan.currency || 'LKR')} / ${planPeriodLabel(plan.durationMonths)}`;
}
