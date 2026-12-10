const { notificationHash } = require('./_lib/payhere.cjs');
const { sendMobitelSms } = require('./_lib/mobitelSms.cjs');
const { supabaseRest } = require('./_lib/supabaseAdmin.cjs');

function noteValue(notes, key) {
  const match = String(notes || '').match(new RegExp(`${key}=([^|]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

function readForm(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    const out = {};
    for (const [key, value] of Object.entries(req.body)) {
      out[key] = Array.isArray(value) ? String(value[0] ?? '') : String(value ?? '');
    }
    return out;
  }
  if (typeof req.body === 'string') {
    return Object.fromEntries(new URLSearchParams(req.body));
  }
  return {};
}

module.exports = async function handler(req, res) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).send('method not allowed');

  try {
    const form = readForm(req);
    const params = {
      merchant_id: form.merchant_id || '',
      order_id: form.order_id || '',
      payhere_amount: form.payhere_amount || '',
      payhere_currency: form.payhere_currency || '',
      status_code: form.status_code || '',
    };
    const md5sig = String(form.md5sig || '').toUpperCase();
    const paymentId = String(form.payment_id || '');
    const expected = notificationHash(params);

    if (!params.order_id || md5sig !== expected) {
      return res.status(400).send('invalid signature');
    }

    const paid = params.status_code === '2';
    const status = paid ? 'paid' : params.status_code === '0' ? 'pending' : 'failed';

    let notes = '';
    try {
      const existingRes = await supabaseRest(
        `payments?receipt_ref=eq.${encodeURIComponent(params.order_id)}&select=*&limit=1`,
      );
      const rows = await existingRes.json();
      const payment = Array.isArray(rows) ? rows[0] : null;
      notes = (payment && payment.notes) || '';

      if (payment && payment.id) {
        await supabaseRest(`payments?id=eq.${encodeURIComponent(payment.id)}`, {
          method: 'PATCH',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({
            status,
            transaction_id: paymentId || payment.transaction_id || null,
            notes: `${notes} | payhere_status=${params.status_code}`,
          }),
        });

        if (paid && payment.registration_id) {
          await supabaseRest(`registrations?id=eq.${encodeURIComponent(payment.registration_id)}`, {
            method: 'PATCH',
            headers: { Prefer: 'return=minimal' },
            body: JSON.stringify({
              payment_status: 'paid',
              payment_ref: params.order_id,
            }),
          });
        }
      }
    } catch (_) {
      // Signature already verified; SMS can still go out.
    }

    if (paid) {
      const phone = noteValue(notes, 'phone') || form.custom_1 || '';
      const band = noteValue(notes, 'band') || form.custom_2 || '';
      if (phone) {
        const text = band
          ? `We 4 You: Payment received for band ${band} and your subscription. Order ${params.order_id}. Thank you.`
          : `We 4 You: Your subscription payment was received. Order ${params.order_id}. Thank you. we4u.care`;
        await sendMobitelSms(phone, text).catch(() => {});
      }
    }

    return res.status(200).send('ok');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'notify failed';
    return res.status(500).send(message);
  }
};
