import { applyCors } from './_lib/cors.js';
import {
  CareersError,
  clean,
  cleanLong,
  deleteCareerFiles,
  deliverPaidSms,
  deliverSms,
  isMissingColumnError,
  parseBody,
  patchApplication,
  requireStaff,
  restJson,
  smsInterviewText,
  smsReceiptText,
  smsUnpaidText,
  smsRejectedText,
  withInterviewMarker,
} from './_lib/careers.js';

const MAX_INTERVIEW_BATCH = 8; // one SMS login per message; keeps a request inside the 30 s function limit

async function scheduleInterviews(res, staff, body) {
  const ids = Array.isArray(body.ids) ? [...new Set(body.ids.map((v) => clean(v, 60)))] : [];
  if (ids.length === 0) throw new CareersError('Select at least one applicant.');
  if (ids.length > MAX_INTERVIEW_BATCH) {
    throw new CareersError(`Schedule at most ${MAX_INTERVIEW_BATCH} applicants per request.`);
  }
  if (ids.some((id) => !/^[0-9a-f-]{36}$/i.test(id))) throw new CareersError('Application not found.', 404);

  const date = clean(body.date, 10);
  const start = clean(body.startTime, 5);
  const end = clean(body.endTime, 5);
  const location = clean(body.location, 120);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
    throw new CareersError('Choose the interview date.');
  }
  const todayLk = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
  if (date < todayLk) throw new CareersError('The interview date cannot be in the past.');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(end)) {
    throw new CareersError('Choose the start and end time.');
  }
  if (end <= start) throw new CareersError('The end time must be after the start time.');
  if (location.length < 3) throw new CareersError('Enter the venue (or "By phone" / "Online").');

  const results = [];
  for (const id of ids) {
    const rows = await restJson(`job_applications?id=eq.${encodeURIComponent(id)}&select=*&limit=1`);
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row) {
      results.push({ id, reference: '', ok: false, detail: 'Application not found.' });
      continue;
    }
    if (row.payment_status !== 'paid') {
      results.push({ id, reference: row.reference, ok: false, detail: 'Skipped: the application fee is not paid.' });
      continue;
    }
    // Prefer real interview_* columns. If those columns are not on the table yet (no Supabase
    // SQL access), fall back to an admin_notes marker so scheduling still works from the app.
    const noteLine = `Interview scheduled ${date} ${start}-${end} (${location}) by ${staff.email || staff.id}`;
    const notes = withInterviewMarker(`${row.admin_notes ? `${row.admin_notes}\n` : ''}${noteLine}`, {
      date,
      start,
      end,
      location,
    });
    try {
      await patchApplication(row.id, {
        interview_date: date,
        interview_start: start,
        interview_end: end,
        interview_location: location,
        status: 'interview',
        admin_notes: notes,
      });
    } catch (err) {
      if (!(err instanceof CareersError) || !isMissingColumnError(err)) throw err;
      await patchApplication(row.id, { status: 'interview', admin_notes: notes });
    }
    const text = smsInterviewText(row, { date, start, end, location });
    const sms = await deliverSms(row, text, 'interview invitation');
    if (sms.ok) {
      await patchApplication(row.id, { interview_notified_at: new Date().toISOString() }).catch(() => {});
    }
    results.push({ id, reference: row.reference, ok: Boolean(sms.ok), detail: sms.detail, text });
  }
  return res.status(200).json({ ok: true, results });
}

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const staff = await requireStaff(req);
    const body = parseBody(req);
    const action = String(body.action || '');

    if (action === 'schedule_interview') {
      return await scheduleInterviews(res, staff, body);
    }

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
      const paidRow = { ...row, payment_status: 'paid' };
      const sms = await deliverPaidSms(paidRow, 'payment verified');
      return res.status(200).json({ ok: true, smsSent: Boolean(sms.ok), smsDetail: sms.detail });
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
      const sms = await deliverSms(row, smsRejectedText(row.reference, row.access_token), 'receipt rejected');
      return res.status(200).json({ ok: true, smsSent: Boolean(sms.ok), smsDetail: sms.detail });
    }

    if (action === 'send_unpaid_reminder') {
      if (row.payment_status === 'paid') {
        throw new CareersError('This application is already paid.', 409);
      }
      if (row.payment_status === 'under_review') {
        throw new CareersError('A bank receipt is waiting for verification. Verify or reject it instead.', 409);
      }
      const sms = await deliverSms(row, smsUnpaidText(row), 'payment not verified reminder');
      return res.status(200).json({ ok: true, smsSent: Boolean(sms.ok), smsDetail: sms.detail });
    }

    if (action === 'delete_application') {
      if (staff.role !== 'admin') {
        throw new CareersError('Only an administrator can delete a job application.', 403);
      }
      await deleteCareerFiles([row.cv_path, row.receipt_path]);
      await restJson(`job_applications?id=eq.${encodeURIComponent(row.id)}`, {
        method: 'DELETE',
        headers: { Prefer: 'return=minimal' },
      });
      return res.status(200).json({ ok: true, deleted: true, reference: row.reference });
    }

    if (action === 'resend_sms') {
      let text;
      let kind;
      if (row.payment_status === 'paid') {
        const sentPaid = await deliverPaidSms(row, 'payment confirmed (resent)');
        return res.status(200).json({ ok: true, smsSent: Boolean(sentPaid.ok), smsDetail: sentPaid.detail });
      } else if (row.payment_status === 'under_review') {
        text = smsReceiptText(row.reference);
        kind = 'receipt received (resent)';
      } else if (row.payment_status === 'rejected') {
        text = smsRejectedText(row.reference, row.access_token);
        kind = 'receipt rejected (resent)';
      } else {
        throw new CareersError('There is nothing to send yet: this application has not been paid or sent a receipt.', 409);
      }
      const sms = await deliverSms(row, text, kind);
      return res.status(200).json({ ok: true, smsSent: Boolean(sms.ok), smsDetail: sms.detail });
    }

    throw new CareersError('Unknown action.');
  } catch (err) {
    if (err instanceof CareersError) return res.status(err.status).json({ error: err.message });
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Request failed' });
  }
}
