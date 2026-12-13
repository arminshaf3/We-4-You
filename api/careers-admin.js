import { applyCors } from './_lib/cors.js';
import { sendMobitelSms } from './_lib/mobitelSms.js';
import {
  CareersError,
  clean,
  cleanLong,
  parseBody,
  patchApplication,
  requireStaff,
  restJson,
  smsPaidText,
  smsRejectedText,
} from './_lib/careers.js';

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const staff = await requireStaff(req);
    const body = parseBody(req);
    const action = String(body.action || '');
    const id = clean(body.id, 60);
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new CareersError('Application not found.', 404);

    const rows = await restJson(`job_applications?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) throw new CareersError('Application not found.', 404);

    const note = cleanLong(body.note, 500);

    if (action === 'verify_payment') {
      if (row.payment_status === 'paid') {
        return res.status(200).json({ ok: true, alreadyPaid: true });
      }
      if (row.payment_method === 'bank' && !row.receipt_path) {
        throw new CareersError('No bank receipt has been uploaded for this application yet.', 409);
      }
      await patchApplication(row.id, {
        payment_status: 'paid',
        status: ['pending_payment', 'payment_review'].includes(row.status) ? 'submitted' : row.status,
        paid_at: new Date().toISOString(),
        verified_by: staff.email || staff.id,
        admin_notes: note ? `${row.admin_notes ? `${row.admin_notes}\n` : ''}${note}` : row.admin_notes,
      });
      const sms = await sendMobitelSms(row.phone, smsPaidText(row.reference, row.job_title)).catch(() => ({ ok: false }));
      return res.status(200).json({ ok: true, smsSent: Boolean(sms.ok) });
    }

    if (action === 'reject_payment') {
      if (row.payment_status === 'paid') {
        throw new CareersError('This application is already marked paid.', 409);
      }
      await patchApplication(row.id, {
        payment_status: 'rejected',
        status: 'pending_payment',
        verified_by: staff.email || staff.id,
        admin_notes: note ? `${row.admin_notes ? `${row.admin_notes}\n` : ''}Receipt rejected: ${note}` : row.admin_notes,
      });
      const sms = await sendMobitelSms(row.phone, smsRejectedText(row.reference, row.access_token)).catch(() => ({ ok: false }));
      return res.status(200).json({ ok: true, smsSent: Boolean(sms.ok) });
    }

    throw new CareersError('Unknown action.');
  } catch (err) {
    if (err instanceof CareersError) return res.status(err.status).json({ error: err.message });
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Request failed' });
  }
}
