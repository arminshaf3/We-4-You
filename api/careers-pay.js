import { applyCors } from './_lib/cors.js';
import {
  checkoutHash,
  checkoutUrl,
  formatPayHereAmount,
  payhereConfigured,
  payhereMissing,
  publicSiteUrl,
} from './_lib/payhere.js';
import { APPLICATION_FEE, CareersError, clean, findApplication, parseBody, patchApplication } from './_lib/careers.js';

/**
 * Starts (or restarts) the PayHere card payment for an existing, unpaid application.
 * Used from the "payment not verified" SMS link so applicants never have to re-upload their CV.
 */
export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = parseBody(req);
    const row = await findApplication(body.reference, String(body.accessToken || ''));

    if (row.payment_status === 'paid') {
      throw new CareersError('This application is already paid. Nothing more is needed.', 409);
    }
    if (row.payment_status === 'under_review') {
      throw new CareersError('Your bank receipt is already being verified.', 409);
    }
    if (!payhereConfigured()) {
      return res.status(200).json({
        configured: false,
        missing: payhereMissing(),
        message: 'Card payment is not switched on yet. Please pay by bank transfer.',
      });
    }

    await patchApplication(row.id, { payment_method: 'payhere', payment_status: 'pending' });

    const site = publicSiteUrl();
    const amount = formatPayHereAmount(APPLICATION_FEE);
    const fullName = clean(row.full_name, 120);
    const nameParts = fullName.split(' ');
    return res.status(200).json({
      ok: true,
      configured: true,
      checkoutUrl: checkoutUrl(),
      fields: {
        merchant_id: process.env.PAYHERE_MERCHANT_ID || '',
        return_url: `${site}/careers/status?ref=${row.reference}&t=${row.access_token}`,
        cancel_url: `${site}/careers/status?ref=${row.reference}&t=${row.access_token}&cancelled=1`,
        notify_url: `${site}/api/payhere-notify`,
        first_name: nameParts[0] || fullName,
        last_name: nameParts.slice(1).join(' ') || nameParts[0] || fullName,
        email: row.email,
        phone: row.phone,
        address: row.city || 'Sri Lanka',
        city: row.city || 'Colombo',
        country: 'Sri Lanka',
        order_id: row.reference,
        items: `WE 4 U job application fee - ${row.job_title}`.slice(0, 120),
        currency: 'LKR',
        amount,
        hash: checkoutHash(row.reference, amount, 'LKR'),
        custom_1: row.phone,
        custom_2: row.job_id,
      },
    });
  } catch (err) {
    if (err instanceof CareersError) return res.status(err.status).json({ error: err.message });
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Could not start the payment' });
  }
}
