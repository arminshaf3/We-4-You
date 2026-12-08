import md5 from 'https://esm.sh/md5@2.3.0';

export function payhereConfigured(): boolean {
  return Boolean(Deno.env.get('PAYHERE_MERCHANT_ID') && Deno.env.get('PAYHERE_MERCHANT_SECRET'));
}

export function payhereMissing(): string[] {
  const missing: string[] = [];
  if (!Deno.env.get('PAYHERE_MERCHANT_ID')) missing.push('PAYHERE_MERCHANT_ID');
  if (!Deno.env.get('PAYHERE_MERCHANT_SECRET')) missing.push('PAYHERE_MERCHANT_SECRET');
  return missing;
}

export function formatPayHereAmount(amount: number): string {
  return Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  });
}

export function checkoutHash(orderId: string, amount: string, currency: string): string {
  const merchantId = Deno.env.get('PAYHERE_MERCHANT_ID') || '';
  const secret = Deno.env.get('PAYHERE_MERCHANT_SECRET') || '';
  const hashedSecret = md5(secret).toString().toUpperCase();
  return md5(`${merchantId}${orderId}${amount}${currency}${hashedSecret}`).toString().toUpperCase();
}

export function notificationHash(params: {
  merchant_id: string;
  order_id: string;
  payhere_amount: string;
  payhere_currency: string;
  status_code: string;
}): string {
  const secret = Deno.env.get('PAYHERE_MERCHANT_SECRET') || '';
  const hashedSecret = md5(secret).toString().toUpperCase();
  return md5(
    `${params.merchant_id}${params.order_id}${params.payhere_amount}${params.payhere_currency}${params.status_code}${hashedSecret}`,
  ).toString().toUpperCase();
}

export function checkoutUrl(): string {
  const sandbox = (Deno.env.get('PAYHERE_SANDBOX') || 'false').toLowerCase() === 'true';
  return sandbox ? 'https://sandbox.payhere.lk/pay/checkout' : 'https://www.payhere.lk/pay/checkout';
}

export function publicSiteUrl(): string {
  return (Deno.env.get('PUBLIC_SITE_URL') || 'https://we4u.care').replace(/\/$/, '');
}
