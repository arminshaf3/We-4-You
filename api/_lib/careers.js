import { randomBytes, timingSafeEqual } from 'node:crypto';
import { sendMobitelSms } from './mobitelSms.js';

export const APPLICATION_FEE = 1000;
export const CAREER_BUCKET = 'career-files';
export const MAX_FILE_BYTES = 3 * 1024 * 1024;
// Number applicants should WhatsApp if they say they paid but the payment was not confirmed.
export const SUPPORT_WHATSAPP = '0770776666';

export class CareersError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function baseUrl() {
  return (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '');
}

function serviceKey() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || '';
}

function anonKey() {
  return process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';
}

function requireService() {
  if (!baseUrl() || !serviceKey()) {
    throw new CareersError(
      'Job applications are not switched on yet. The developer must add SUPABASE_SERVICE_ROLE_KEY (and SUPABASE_URL) in Vercel and redeploy.',
      503,
    );
  }
}

export async function rest(path, init = {}) {
  requireService();
  const headers = new Headers(init.headers || {});
  headers.set('apikey', serviceKey());
  headers.set('Authorization', `Bearer ${serviceKey()}`);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  return fetch(`${baseUrl()}/rest/v1/${path.replace(/^\//, '')}`, { ...init, headers });
}

export async function restJson(path, init = {}) {
  const res = await rest(path, init);
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = null;
  }
  if (!res.ok) {
    const code = data && data.code;
    if (code === '42P01' || code === 'PGRST205' || res.status === 404) {
      throw new CareersError('The careers database tables are missing. The developer must run supabase/migrations/20261213_careers.sql.', 503);
    }
    throw new CareersError((data && (data.message || data.error)) || `Database error (${res.status})`, 502);
  }
  return data;
}

export async function uploadObject(path, buffer, contentType) {
  requireService();
  const res = await fetch(`${baseUrl()}/storage/v1/object/${CAREER_BUCKET}/${path}`, {
    method: 'POST',
    headers: {
      apikey: serviceKey(),
      Authorization: `Bearer ${serviceKey()}`,
      'Content-Type': contentType,
      'x-upsert': 'false',
    },
    body: buffer,
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    if (/bucket not found/i.test(detail)) {
      throw new CareersError('The career-files storage bucket is missing. The developer must run supabase/migrations/20261213_careers.sql.', 503);
    }
    throw new CareersError(`Could not store the uploaded file (${res.status}).`, 502);
  }
}

/** Best-effort delete of CV / receipt files. Failures are ignored so a missing file does not block removing the row. */
export async function deleteCareerFiles(paths) {
  requireService();
  const list = (Array.isArray(paths) ? paths : []).map((p) => String(p || '').replace(/^\/+/, '')).filter(Boolean);
  if (list.length === 0) return;
  await fetch(`${baseUrl()}/storage/v1/object/${CAREER_BUCKET}`, {
    method: 'DELETE',
    headers: {
      apikey: serviceKey(),
      Authorization: `Bearer ${serviceKey()}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(list),
  }).catch(() => {});
}

const SIGNATURES = {
  pdf: { type: 'application/pdf', check: (b) => b.slice(0, 4).toString('latin1') === '%PDF' },
  doc: { type: 'application/msword', check: (b) => b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0 },
  docx: {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    check: (b) => b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04,
  },
  jpg: { type: 'image/jpeg', check: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  png: { type: 'image/png', check: (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 },
  webp: {
    type: 'image/webp',
    check: (b) => b.slice(0, 4).toString('latin1') === 'RIFF' && b.slice(8, 12).toString('latin1') === 'WEBP',
  },
};

export function decodeFile(file, allowedExts, label) {
  if (!file || typeof file !== 'object' || !file.base64) {
    throw new CareersError(`${label} is required.`);
  }
  const rawName = String(file.name || label).replace(/[^\w.\- ]/g, '_').slice(0, 120);
  const ext = (rawName.split('.').pop() || '').toLowerCase().replace('jpeg', 'jpg');
  if (!allowedExts.includes(ext)) {
    throw new CareersError(`${label} must be one of: ${allowedExts.join(', ').toUpperCase()}.`);
  }
  const b64 = String(file.base64).replace(/^data:[^;]+;base64,/, '');
  const buffer = Buffer.from(b64, 'base64');
  if (buffer.length === 0) throw new CareersError(`${label} is empty.`);
  if (buffer.length > MAX_FILE_BYTES) throw new CareersError(`${label} is larger than 3 MB.`);
  const sig = SIGNATURES[ext];
  if (!sig || !sig.check(buffer)) {
    throw new CareersError(`${label} does not look like a valid ${ext.toUpperCase()} file.`);
  }
  return { buffer, ext, name: rawName, contentType: sig.type };
}

const REF_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function makeReference() {
  const bytes = randomBytes(8);
  let out = 'JOB-';
  for (const b of bytes) out += REF_ALPHABET[b % REF_ALPHABET.length];
  return out;
}

export function makeToken() {
  return randomBytes(10).toString('hex');
}

export function tokenMatches(a, b) {
  const left = Buffer.from(String(a || ''));
  const right = Buffer.from(String(b || ''));
  return left.length > 0 && left.length === right.length && timingSafeEqual(left, right);
}

export function clean(value, max = 200) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function cleanLong(value, max = 2000) {
  return String(value ?? '').replace(/\r/g, '').trim().slice(0, max);
}

export function parseBody(req) {
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body || '{}');
    } catch {
      throw new CareersError('Invalid JSON');
    }
  }
  return req.body || {};
}

export async function findApplication(reference, token) {
  const ref = clean(reference, 40);
  if (!/^JOB-[A-Z0-9]{8}$/.test(ref)) throw new CareersError('Application reference not found.', 404);
  const rows = await restJson(`job_applications?reference=eq.${encodeURIComponent(ref)}&select=*&limit=1`);
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row) throw new CareersError('Application reference not found.', 404);
  if (token !== undefined && !tokenMatches(row.access_token, token)) {
    throw new CareersError('This link is not valid for that application.', 403);
  }
  return row;
}

export async function patchApplication(id, patch) {
  await restJson(`job_applications?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify(patch),
  });
}

export async function requireStaff(req) {
  const header = String(req.headers.authorization || '');
  if (!/^bearer /i.test(header)) throw new CareersError('Staff sign-in required.', 401);
  const url = baseUrl();
  const anon = anonKey();
  if (!url || !anon) throw new CareersError('Supabase is not configured on Vercel.', 503);

  const userRes = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: anon, Authorization: header },
  });
  if (!userRes.ok) throw new CareersError('Staff sign-in required.', 401);
  const user = await userRes.json();
  if (!user || !user.id) throw new CareersError('Staff sign-in required.', 401);

  const profiles = await restJson(`profiles?id=eq.${encodeURIComponent(user.id)}&select=role&limit=1`);
  const role = Array.isArray(profiles) && profiles[0] ? profiles[0].role : '';
  if (role !== 'admin' && role !== 'support') throw new CareersError('Staff access required.', 403);
  return { id: user.id, email: user.email || '', role };
}

function shortTitle(title) {
  const t = clean(title, 80).replace(/\s*\([^)]*\)/g, '').trim();
  return t.length > 30 ? `${t.slice(0, 29).trim()}...` : t;
}

export function invoiceNo(reference) {
  return `INV-${String(reference || '').replace(/^JOB-/, '')}`;
}

function siteOrigin() {
  return (process.env.PUBLIC_SITE_URL || 'https://www.we4u.care').replace(/^https?:\/\//, '').replace(/\/$/, '');
}

/** Short invoice link that fits inside one SMS, e.g. we4u.care/i/JOB-ABCD2345/0123456789abcdef0123 */
export function invoiceLink(reference, token) {
  return `${siteOrigin()}/i/${reference}/${token}`;
}

export function smsPaidText(row) {
  return `WE 4 U: Thanks for applying! We received your LKR 1,000 payment for ${shortTitle(row.job_title)}. We will call you to inform the date.`.slice(0, 160);
}

export function smsInvoiceText(row) {
  return `WE 4 U: Invoice for application ${row.reference} (${shortTitle(row.job_title)}): ${invoiceLink(row.reference, row.access_token)}`.slice(0, 160);
}

/** Short link that opens the status page on its 'payment not completed' view (retry card / bank). */
export function payLink(reference, token) {
  return `${siteOrigin()}/p/${reference}/${token}`;
}

export function smsUnpaidText(row) {
  if (row.payment_method === 'bank') {
    return `WE 4 U: Payment for ${row.reference} not received. Pay and upload receipt, or WhatsApp proof to ${SUPPORT_WHATSAPP}: ${payLink(row.reference, row.access_token)}`.slice(0, 160);
  }
  return `WE 4 U: Card payment for ${row.reference} not verified. Pay again or, if paid, WhatsApp proof to ${SUPPORT_WHATSAPP}: ${payLink(row.reference, row.access_token)}`.slice(0, 160);
}

export function smsReceiptText(reference) {
  return `WE 4 U: We got your bank receipt for application ${reference}. We will SMS you once the payment is verified.`.slice(0, 160);
}

export function smsRejectedText(reference, token) {
  return `WE 4 U: Receipt for ${reference} not verified. Re-upload: ${siteOrigin()}/careers/status?ref=${reference}&t=${token}`.slice(0, 160);
}

/**
 * Sends an SMS for an application and records what Mobitel answered, so staff can see in the admin
 * panel whether it went out (and why not). The log columns come from migration 20261214; if they are
 * missing the SMS result is still returned, it is just not stored.
 */
export async function deliverSms(row, text, kind) {
  const result = await sendMobitelSms(row.phone, text);
  try {
    await patchApplication(row.id, {
      sms_status: result.ok ? 'sent' : 'failed',
      sms_detail: `${kind}: ${result.detail}${result.alias ? ` (sender ${result.alias})` : ''}`.slice(0, 300),
      sms_sent_at: new Date().toISOString(),
    });
  } catch (_) {}
  return result;
}

/**
 * Payment-confirmed notification, sent as two SMS because one message holds only 160 characters:
 * 1) thanks + applied position + "we will call you to inform the date", 2) the invoice link.
 */
export async function deliverPaidSms(row, kind = 'payment confirmed') {
  const first = await sendMobitelSms(row.phone, smsPaidText(row));
  const second = await sendMobitelSms(row.phone, smsInvoiceText(row));
  const ok = Boolean(first.ok && second.ok);
  const detail = `${kind}: confirmation ${first.ok ? 'sent' : `failed (${first.detail})`}; invoice ${second.ok ? 'sent' : `failed (${second.detail})`}`;
  try {
    await patchApplication(row.id, {
      sms_status: ok ? 'sent' : 'failed',
      sms_detail: detail.slice(0, 300),
      sms_sent_at: new Date().toISOString(),
    });
  } catch (_) {}
  return { ok, detail };
}

// ---------------------------------------------------------------------------
// Interview scheduling
// ---------------------------------------------------------------------------

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** '2026-12-22' -> 'Tue 22 Dec' (no timezone maths, the date is a plain calendar date). */
export function interviewDateLabel(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || ''));
  if (!m) return '';
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/** '14:30' -> '2:30PM' */
export function interviewTimeLabel(hhmm) {
  const m = /^(\d{2}):(\d{2})$/.exec(String(hhmm || ''));
  if (!m) return '';
  const h = Number(m[1]);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${h % 12 === 0 ? 12 : h % 12}:${m[2]}${suffix}`;
}

/**
 * Interview invitation SMS (one message, max 160 characters). The venue is shortened if needed.
 * Keep in sync with src/content/interviewSms.ts, which renders the same text as a preview in the admin panel.
 */
export function smsInterviewText(row, slot) {
  const when = `${interviewDateLabel(slot.date)}, ${interviewTimeLabel(slot.start)}-${interviewTimeLabel(slot.end)}`;
  const build = (venue) =>
    `WE 4 U: Interview for ${shortTitle(row.job_title)} on ${when}. Venue: ${venue}. Ref ${row.reference}. Call ${SUPPORT_WHATSAPP}.`;
  let venue = clean(slot.location, 120);
  const over = build(venue).length - 160;
  if (over > 0) {
    const keep = Math.max(4, venue.length - over - 3);
    venue = `${venue.slice(0, keep).trim()}...`;
  }
  return build(venue).slice(0, 160);
}

/** Machine-readable interview block stored in admin_notes when the interview_* columns are not yet on the table. */
const INTERVIEW_MARKER_START = '[[WE4U_INTERVIEW]]';
const INTERVIEW_MARKER_END = '[[/WE4U_INTERVIEW]]';

export function parseInterviewMarker(notes) {
  const text = String(notes || '');
  const start = text.indexOf(INTERVIEW_MARKER_START);
  const end = text.indexOf(INTERVIEW_MARKER_END);
  if (start < 0 || end < 0 || end <= start) return null;
  const block = text.slice(start + INTERVIEW_MARKER_START.length, end);
  const get = (key) => {
    const m = block.match(new RegExp(`(?:^|\\n)${key}=([^\\n]*)`));
    return m ? m[1].trim() : '';
  };
  const date = get('date');
  const startTime = get('start');
  const endTime = get('end');
  const location = get('location');
  if (!date || !startTime || !endTime) return null;
  return { date, start: startTime, end: endTime, location };
}

export function stripInterviewMarker(notes) {
  return String(notes || '')
    .replace(/\[\[WE4U_INTERVIEW\]\][\s\S]*?\[\[\/WE4U_INTERVIEW\]\]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function withInterviewMarker(notes, slot) {
  const body = [
    INTERVIEW_MARKER_START,
    `date=${clean(slot.date, 10)}`,
    `start=${clean(slot.start, 5)}`,
    `end=${clean(slot.end, 5)}`,
    `location=${clean(slot.location, 120)}`,
    INTERVIEW_MARKER_END,
  ].join('\n');
  const base = stripInterviewMarker(notes);
  return `${base ? `${base}\n` : ''}${body}`.slice(0, 2000);
}

export function isMissingColumnError(err) {
  const message = err instanceof Error ? err.message : String(err || '');
  return /column|schema cache|PGRST204|Could not find/i.test(message);
}
