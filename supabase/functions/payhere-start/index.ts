import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.117.2';
import { corsHeaders } from '../_shared/requireStaff.ts';
import { checkoutHash, checkoutUrl, formatPayHereAmount, payhereConfigured, payhereMissing, publicSiteUrl } from '../_shared/payhere.ts';

serve(async (req) => {
  const headers = corsHeaders(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers });

  try {
    if (!payhereConfigured()) {
      return new Response(JSON.stringify({
        configured: false,
        missing: payhereMissing(),
        message: 'Add the PayHere merchant ID and merchant secret before checkout can open.',
      }), { status: 200, headers: { ...headers, 'Content-Type': 'application/json' } });
    }

    const body = await req.json();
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
      return new Response(JSON.stringify({ error: 'Plan, name, email, and mobile number are required for PayHere.' }), {
        status: 400,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');
    const { data: plan, error: planError } = await supabase.from('plans').select('*').eq('id', planId).maybeSingle();
    if (planError || !plan || !plan.is_active) {
      return new Response(JSON.stringify({ error: 'That subscription plan is not available.' }), {
        status: 400,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    const amount = formatPayHereAmount(Number(plan.price || 0));
    const currency = String(plan.currency || 'LKR').toUpperCase() === 'USD' ? 'USD' : 'LKR';
    const orderId = `PH-${Date.now()}`;
    const merchantId = Deno.env.get('PAYHERE_MERCHANT_ID') || '';
    const site = publicSiteUrl();
    const notifyUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/payhere-notify`;

    const { error: insertError } = await supabase.from('payments').insert({
      receipt_ref: orderId,
      type: 'subscription',
      method: 'card',
      amount: Number(amount),
      currency,
      status: 'pending',
      payer_name: `${firstName} ${lastName}`.trim(),
      registration_id: registrationId,
      notes: `PayHere|phone=${phone}|email=${email}|band=${bandCode}|plan=${planId}`,
    });
    if (insertError) {
      return new Response(JSON.stringify({ error: insertError.message }), {
        status: 400,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    const fields = {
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
    };

    return new Response(JSON.stringify({ configured: true, checkoutUrl: checkoutUrl(), fields }), {
      status: 200,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Could not start PayHere checkout';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }
});
