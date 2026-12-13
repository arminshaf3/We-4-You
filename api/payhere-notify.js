import { notificationHash } from './_lib/payhere.js';
import { sendMobitelSms } from './_lib/mobitelSms.js';
import { supabaseRest } from './_lib/supabaseAdmin.js';
import { APPLICATION_FEE, deliverSms, patchApplication, restJson, smsPaidText } from './_lib/careers.js';

async function handleJobApplicationPayment(params, paymentId, paid, form) {
  try {
    const rows = await restJson(
      `job_applications?reference=eq.${encodeURIComponent(params.order_id)}&select=*&limit=1`,
    );
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row || row.payment_status === 'paid') return;

    if (!paid) {
      if (params.status_code !== '0') await patchApplication(row.id, { payment_status: 'failed' });
      return;
    }

    const amountOk =
      params.payhere_currency === 'LKR' && Number(params.payhere_amount) >= APPLICATION_FEE;
    if (!amountOk) {
      await patchApplication(row.id, {
        payment_status: 'failed',
        admin_notes: `PayHere amount mismatch: ${params.payhere_currency} ${params.payhere_amount}`,
      });
      return;
    }

    // Signed PayHere callback with a paid status and the right amount: this is how we know the
    // applicant paid by PayHere (payment_method = payhere, payment_ref = PayHere payment id).
    await patchApplication(row.id, {
      payment_method: 'payhere',
      payment_status: 'paid',
      status: 'submitted',
      payment_ref: paymentId || params.order_id,
      paid_at: new Date().toISOString(),
    });
    // Extra PayHere details (card brand, masked card). Needs migration 20261214; ignored if absent.
    await patchApplication(row.id, {
      payhere_method: String(form.method || '').slice(0, 40) || null,
      payhere_card: String(form.card_no || '').slice(-8) || null,
    }).catch(() => {});
    await deliverSms({ ...row, payment_method: 'payhere' }, smsPaidText({ ...row, payment_method: 'payhere' }), 'payment confirmed');
  } catch (err) {
    console.error('[payhere-notify] job application update failed', err instanceof Error ? err.message : err);
  }
}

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

export default async function handler(req, res) {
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

    if (params.order_id.startsWith('JOB-')) {
      await handleJobApplicationPayment(params, paymentId, paid, form);
      return res.status(200).send('ok');
    }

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
    } catch (_) {}

    if (paid) {
      const phone = noteValue(notes, 'phone') || form.custom_1 || '';
      const band = noteValue(notes, 'band') || form.custom_2 || '';
      if (phone) {
        const text = band
          ? `WE 4 U: Payment received for band ${band} and your subscription. Order ${params.order_id}. Thank you.`
          : `WE 4 U: Your subscription payment was received. Order ${params.order_id}. Thank you. we4u.care`;
        await sendMobitelSms(phone, text).catch(() => {});
      }
    }

    return res.status(200).send('ok');
  } catch (err) {
    const message = err instanceof Error ? err.message : 'notify failed';
    return res.status(500).send(message);
  }
}
