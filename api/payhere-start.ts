import type { VercelRequest, VercelResponse } from '@vercel/node';
import { applyCors } from './_lib/cors';
import {
  checkoutHash,
  checkoutUrl,
  formatPayHereAmount,
  payhereConfigured,
  payhereMissing,
  publicSiteUrl,
} from './_lib/payhere';
import { supabaseRest } from './_lib/supabaseAdmin';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    if (!payhereConfigured()) {
      return res.status(200).json({
        configured: false,
        missing: payhereMissing(),
        message: 'Add PAYHERE_MERCHANT_ID and PAYHERE_MERCHANT_SECRET in Vercel Environment Variables.',
      });
    }

    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const planId = String(body.planId || '');
    const firstName = String(body.firstName || '').trim();
    const lastName = String(body.lastName || '').trim() || firstName;
    const email = String(body.email || '').trim();
    const phone = String(body.phone || '').trim();
    const address = String(body.address || 'Colombo').trim();
    const city = String(body.city || 'Colombo').trim();
    const registrationId = body.registrationId ? String(body.registrationId) : null;
    const bandCode = body.bandCode ? String(body.bandCode) : '';

    if (!planId || !firstName || !email || !phone) {
      return res.status(400).json({ error: 'Plan, name, email, and mobile number are required for PayHere.' });
    }

    const planRes = await supabaseRest(`plans?id=eq.${encodeURIComponent(planId)}&select=*&limit=1`);
    const plans = await planRes.json();
    const plan = Array.isArray(plans) ? plans[0] : null;
    if (!planRes.ok || !plan || plan.is_active === false) {
      return res.status(400).json({ error: 'That subscription plan is not available.' });
    }

    const amount = formatPayHereAmount(Number(plan.price || 0));
    const currency = String(plan.currency || 'LKR').toUpperCase() === 'USD' ? 'USD' : 'LKR';
    const orderId = `PH-${Date.now()}`;
    const merchantId = process.env.PAYHERE_MERCHANT_ID || '';
    const site = publicSiteUrl();
    const notifyUrl = `${site}/api/payhere-notify`;

    try {
      await supabaseRest('payments', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({
          receipt_ref: orderId,
          type: 'subscription',
          method: 'card',
          amount: Number(amount),
          currency,
          status: 'pending',
          payer_name: `${firstName} ${lastName}`.trim(),
          registration_id: registrationId,
          notes: `PayHere|phone=${phone}|email=${email}|band=${bandCode}|plan=${planId}`,
        }),
      });
    } catch {
      // Checkout can still open; payment row may need service-role key on Vercel.
    }

    return res.status(200).json({
      configured: true,
      checkoutUrl: checkoutUrl(),
      fields: {
        merchant_id: merchantId,
        return_url: `${site}/registration/confirmation?payment=return&order=${orderId}`,
        cancel_url: `${site}/subscriptions?payment=cancelled`,
        notify_url: notifyUrl,
        first_name: firstName,
        last_name: lastName,
        email,
        phone,
        address,
        city,
        country: 'Sri Lanka',
        order_id: orderId,
        items: `We 4 You ${plan.name}`,
        currency,
        amount,
        hash: checkoutHash(orderId, amount, currency),
        custom_1: phone,
        custom_2: bandCode || registrationId || '',
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Could not start PayHere checkout';
    return res.status(500).json({ error: message });
  }
}
