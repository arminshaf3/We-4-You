import { applyCors } from './_lib/cors.js';
import {
  checkoutHash,
  checkoutUrl,
  formatPayHereAmount,
  payhereConfigured,
  payhereMissing,
  publicSiteUrl,
} from './_lib/payhere.js';
import { supabaseRest } from './_lib/supabaseAdmin.js';
import { ANNUAL_PLAN, MONTHLY_PLAN, officialPlan } from './_lib/billing.js';

async function ensureOfficialPlans() {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  for (const plan of [MONTHLY_PLAN, ANNUAL_PLAN]) {
    await supabaseRest('plans?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(plan),
    }).catch(() => {});
  }
  // Older USD multi-year plans are replaced by the monthly and annual Sri Lanka plans.
  await supabaseRest('plans?id=in.(plan_2year,plan_3year,PLAN-2YEAR,PLAN-GUARDIAN-PLUS)', {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ is_active: false }),
  }).catch(() => {});
}

export default async function handler(req, res) {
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

    await ensureOfficialPlans();
    const official = officialPlan(planId);
    if (!official) {
      return res.status(400).json({ error: 'Please choose the monthly plan or the annual plan.' });
    }

    const planRes = await supabaseRest(`plans?id=eq.${encodeURIComponent(official.id)}&select=*&limit=1`);
    const plans = await planRes.json();
    const plan = Array.isArray(plans) ? plans[0] : null;
    if (!planRes.ok) {
      return res.status(502).json({
        error: 'Could not load subscription plans from Supabase. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or VITE_SUPABASE_*) on Vercel.',
        status: planRes.status,
      });
    }
    if (!plan || plan.is_active === false) {
      return res.status(400).json({ error: `That subscription plan is not available (${planId}).` });
    }

    const amount = formatPayHereAmount(official.price);
    const currency = 'LKR';
    if (currency === 'LKR' && Number(amount) < 20) {
      return res.status(400).json({
        error: `PayHere requires at least LKR 20.00. This plan is LKR ${amount}. Raise the plan price in Admin → Plans, then try again.`,
      });
    }
    const orderId = `PH-${Date.now()}`;
    const merchantId = process.env.PAYHERE_MERCHANT_ID || '';
    const site = publicSiteUrl();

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
    } catch (_) {}

    return res.status(200).json({
      configured: true,
      checkoutUrl: checkoutUrl(),
      fields: {
        merchant_id: merchantId,
        return_url: `${site}/registration/confirmation?payment=return&order=${orderId}`,
        cancel_url: `${site}/subscriptions?payment=cancelled`,
        notify_url: `${site}/api/payhere-notify`,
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
