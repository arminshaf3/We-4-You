import { createHash } from 'crypto';

export function payhereConfigured(): boolean {
  return Boolean(process.env.PAYHERE_MERCHANT_ID && process.env.PAYHERE_MERCHANT_SECRET);
}

export function payhereMissing(): string[] {
  const missing: string[] = [];
  if (!process.env.PAYHERE_MERCHANT_ID) missing.push('PAYHERE_MERCHANT_ID');
  if (!process.env.PAYHERE_MERCHANT_SECRET) missing.push('PAYHERE_MERCHANT_SECRET');
  return missing;
}

export function formatPayHereAmount(amount: number): string {
  return Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  });
}

function md5Upper(value: string): string {
  return createHash('md5').update(value, 'utf8').digest('hex').toUpperCase();
}

export function checkoutHash(orderId: string, amount: string, currency: string): string {
  const merchantId = process.env.PAYHERE_MERCHANT_ID || '';
  const hashedSecret = md5Upper(process.env.PAYHERE_MERCHANT_SECRET || '');
  return md5Upper(`${merchantId}${orderId}${amount}${currency}${hashedSecret}`);
}

export function notificationHash(params: {
  merchant_id: string;
  order_id: string;
  payhere_amount: string;
  payhere_currency: string;
  status_code: string;
}): string {
  const hashedSecret = md5Upper(process.env.PAYHERE_MERCHANT_SECRET || '');
  return md5Upper(
    `${params.merchant_id}${params.order_id}${params.payhere_amount}${params.payhere_currency}${params.status_code}${hashedSecret}`,
  );
}

export function checkoutUrl(): string {
  const sandbox = (process.env.PAYHERE_SANDBOX || 'false').toLowerCase() === 'true';
  return sandbox ? 'https://sandbox.payhere.lk/pay/checkout' : 'https://www.payhere.lk/pay/checkout';
}

export function publicSiteUrl(): string {
  return (process.env.PUBLIC_SITE_URL || 'https://www.we4u.care').replace(/\/$/, '');
}
