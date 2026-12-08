import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.117.2';
import { notificationHash } from '../_shared/payhere.ts';
import { sendMobitelSms } from '../_shared/mobitelSms.ts';

function noteValue(notes: string, key: string): string {
  const match = String(notes || '').match(new RegExp(`${key}=([^|]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { status: 200 });
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 });

  try {
    const form = await req.formData();
    const params = {
      merchant_id: String(form.get('merchant_id') || ''),
      order_id: String(form.get('order_id') || ''),
      payhere_amount: String(form.get('payhere_amount') || ''),
      payhere_currency: String(form.get('payhere_currency') || ''),
      status_code: String(form.get('status_code') || ''),
    };
    const md5sig = String(form.get('md5sig') || '').toUpperCase();
    const paymentId = String(form.get('payment_id') || '');
    const expected = notificationHash(params);

    if (!params.order_id || md5sig !== expected) {
      return new Response('invalid signature', { status: 400 });
    }

    const supabase = createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '');
    const { data: payment } = await supabase.from('payments').select('*').eq('receipt_ref', params.order_id).maybeSingle();
    if (!payment) return new Response('order not found', { status: 404 });

    const paid = params.status_code === '2';
    const status = paid ? 'paid' : params.status_code === '0' ? 'pending' : 'failed';

    await supabase.from('payments').update({
      status,
      transaction_id: paymentId || payment.transaction_id,
      notes: `${payment.notes || ''} | payhere_status=${params.status_code}`,
    }).eq('id', payment.id);

    if (paid && payment.registration_id) {
      await supabase.from('registrations').update({
        payment_status: 'paid',
        payment_ref: params.order_id,
      }).eq('id', payment.registration_id);
    }

    if (paid) {
      const phone = noteValue(payment.notes || '', 'phone');
      const band = noteValue(payment.notes || '', 'band');
      if (phone) {
        const text = band
          ? `We 4 You: Payment received for band ${band} and your subscription. Order ${params.order_id}. Thank you.`
          : `We 4 You: Your subscription payment was received. Order ${params.order_id}. Thank you. we4u.care`;
        await sendMobitelSms(phone, text).catch(() => {});
      }
    }

    return new Response('ok', { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'notify failed';
    return new Response(message, { status: 500 });
  }
});
