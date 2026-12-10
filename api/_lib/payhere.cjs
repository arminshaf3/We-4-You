const { createHash } = require('crypto');

function payhereConfigured() {
  return Boolean(process.env.PAYHERE_MERCHANT_ID && process.env.PAYHERE_MERCHANT_SECRET);
}

function payhereMissing() {
  const missing = [];
  if (!process.env.PAYHERE_MERCHANT_ID) missing.push('PAYHERE_MERCHANT_ID');
  if (!process.env.PAYHERE_MERCHANT_SECRET) missing.push('PAYHERE_MERCHANT_SECRET');
  return missing;
}

function formatPayHereAmount(amount) {
  return Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    useGrouping: false,
  });
}

function md5Upper(value) {
  return createHash('md5').update(value, 'utf8').digest('hex').toUpperCase();
}

function checkoutHash(orderId, amount, currency) {
  const merchantId = process.env.PAYHERE_MERCHANT_ID || '';
  const hashedSecret = md5Upper(process.env.PAYHERE_MERCHANT_SECRET || '');
  return md5Upper(`${merchantId}${orderId}${amount}${currency}${hashedSecret}`);
}

function notificationHash(params) {
  const hashedSecret = md5Upper(process.env.PAYHERE_MERCHANT_SECRET || '');
  return md5Upper(
    `${params.merchant_id}${params.order_id}${params.payhere_amount}${params.payhere_currency}${params.status_code}${hashedSecret}`,
  );
}

function checkoutUrl() {
  const sandbox = (process.env.PAYHERE_SANDBOX || 'false').toLowerCase() === 'true';
  return sandbox ? 'https://sandbox.payhere.lk/pay/checkout' : 'https://www.payhere.lk/pay/checkout';
}

function publicSiteUrl() {
  return (process.env.PUBLIC_SITE_URL || 'https://www.we4u.care').replace(/\/$/, '');
}

module.exports = {
  payhereConfigured,
  payhereMissing,
  formatPayHereAmount,
  checkoutHash,
  notificationHash,
  checkoutUrl,
  publicSiteUrl,
};
