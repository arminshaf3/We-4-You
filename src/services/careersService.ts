import { supabase } from '../lib/supabase';

export const MAX_UPLOAD_BYTES = 3 * 1024 * 1024;

export type PaymentMethod = 'payhere' | 'bank';

export type PaymentStatus = 'pending' | 'awaiting_receipt' | 'under_review' | 'paid' | 'rejected' | 'failed';

export type ApplicationStatus =
  | 'pending_payment'
  | 'payment_review'
  | 'submitted'
  | 'reviewing'
  | 'shortlisted'
  | 'interview'
  | 'offered'
  | 'hired'
  | 'rejected'
  | 'withdrawn';

export interface UploadFile {
  name: string;
  base64: string;
}

export interface ApplyInput {
  jobId: string;
  jobTitle: string;
  department: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  nic: string;
  education: string;
  experienceYears: string;
  currentEmployer: string;
  expectedSalary: string;
  availableFrom: string;
  linkedinUrl: string;
  answers: { question: string; answer: string }[];
  paymentMethod: PaymentMethod;
  consent: boolean;
  cv: UploadFile;
}

export interface ApplyResult {
  method: PaymentMethod;
  reference: string;
  accessToken: string;
  checkoutUrl?: string;
  fields?: Record<string, string>;
}

export interface ApplicationStatusResult {
  reference: string;
  jobTitle: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  status: ApplicationStatus;
  amount: number;
  currency: string;
  invoice: ApplicationInvoice | null;
}

export interface ApplicationInvoice {
  number: string;
  issuedAt: string;
  applicantName: string;
  email: string;
  phone: string;
  paymentMethod: PaymentMethod;
  paymentRef: string | null;
  cardMethod: string | null;
  department: string | null;
}

export function fileToUpload(file: File): Promise<UploadFile> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve({ name: file.name, base64: result.slice(result.indexOf(',') + 1) });
    };
    reader.readAsDataURL(file);
  });
}

async function postJson(url: string, body: unknown, token?: string) {
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('Could not reach the server. Check your internet connection and try again.');
  }
  return readJson(response, url);
}

async function readJson(response: Response, url: string) {
  const raw = await response.text();
  let data: any = null;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = null;
  }
  if (response.status === 404 && !data) {
    throw new Error(`The service ${url} is not live yet. Please try again later or contact the office.`);
  }
  if (response.status === 413) {
    throw new Error('Your files are too large. Please keep each file under 3 MB.');
  }
  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status}).`);
  }
  return data;
}

export async function submitApplication(input: ApplyInput): Promise<ApplyResult> {
  const data = await postJson('/api/careers-apply', input);
  if (data?.configured === false) {
    throw new Error(data?.message || 'Card payment is not available yet. Please choose bank transfer.');
  }
  return data as ApplyResult;
}

export async function uploadBankReceipt(input: {
  reference: string;
  accessToken: string;
  receipt: UploadFile;
  transferDate?: string;
  bankReference?: string;
  payerName?: string;
}): Promise<void> {
  await postJson('/api/careers-receipt', input);
}

export async function fetchApplicationStatus(reference: string, token: string): Promise<ApplicationStatusResult> {
  let response: Response;
  try {
    response = await fetch(`/api/careers-status?ref=${encodeURIComponent(reference)}&t=${encodeURIComponent(token)}`);
  } catch {
    throw new Error('Could not reach the server.');
  }
  return (await readJson(response, '/api/careers-status')) as ApplicationStatusResult;
}

/** Restart the PayHere card payment for an existing unpaid application (no new CV upload needed). */
export async function payExistingApplication(reference: string, accessToken: string): Promise<void> {
  const data = await postJson('/api/careers-pay', { reference, accessToken });
  if (data?.configured === false) {
    throw new Error(data?.message || 'Card payment is not available yet. Please pay by bank transfer.');
  }
  redirectToPayHere(data.checkoutUrl, data.fields);
}

export function redirectToPayHere(checkoutUrl: string, fields: Record<string, string>) {
  const form = document.createElement('form');
  form.method = 'POST';
  form.action = checkoutUrl;
  Object.entries(fields).forEach(([name, value]) => {
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = name;
    input.value = String(value ?? '');
    form.appendChild(input);
  });
  document.body.appendChild(form);
  form.submit();
}

// ---------------------------------------------------------------------------
// Admin / staff access
// ---------------------------------------------------------------------------

export interface JobApplication {
  id: string;
  reference: string;
  accessToken: string;
  jobId: string;
  jobTitle: string;
  department: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  nic: string;
  education: string;
  experienceYears: string;
  currentEmployer: string;
  expectedSalary: string;
  availableFrom: string;
  linkedinUrl: string;
  answers: { question: string; answer: string }[];
  cvPath: string;
  cvFilename: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  amount: number;
  currency: string;
  paymentRef: string;
  receiptPath: string;
  receiptFilename: string;
  bankTransferDate: string;
  bankReference: string;
  bankPayerName: string;
  paidAt: string;
  verifiedBy: string;
  status: ApplicationStatus;
  adminNotes: string;
  createdAt: string;
  smsStatus: string;
  smsDetail: string;
  smsSentAt: string;
  payhereMethod: string;
  payhereCard: string;
  interviewDate: string;
  interviewStart: string;
  interviewEnd: string;
  interviewLocation: string;
}

const INTERVIEW_MARKER_START = '[[WE4U_INTERVIEW]]';
const INTERVIEW_MARKER_END = '[[/WE4U_INTERVIEW]]';

function parseInterviewMarker(notes: string | null | undefined) {
  const text = String(notes || '');
  const start = text.indexOf(INTERVIEW_MARKER_START);
  const end = text.indexOf(INTERVIEW_MARKER_END);
  if (start < 0 || end < 0 || end <= start) return null;
  const block = text.slice(start + INTERVIEW_MARKER_START.length, end);
  const get = (key: string) => {
    const match = block.match(new RegExp(`(?:^|\\n)${key}=([^\\n]*)`));
    return match ? match[1].trim() : '';
  };
  const date = get('date');
  const startTime = get('start');
  const endTime = get('end');
  const location = get('location');
  if (!date || !startTime || !endTime) return null;
  return { date, start: startTime, end: endTime, location };
}

function stripInterviewMarker(notes: string | null | undefined) {
  return String(notes || '')
    .replace(/\[\[WE4U_INTERVIEW\]\][\s\S]*?\[\[\/WE4U_INTERVIEW\]\]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function extractInterviewMarkerBlock(notes: string | null | undefined) {
  const text = String(notes || '');
  const start = text.indexOf(INTERVIEW_MARKER_START);
  const end = text.indexOf(INTERVIEW_MARKER_END);
  if (start < 0 || end < 0 || end <= start) return '';
  return text.slice(start, end + INTERVIEW_MARKER_END.length).trim();
}

function mapApplication(row: any): JobApplication {
  const fromNotes = parseInterviewMarker(row.admin_notes);
  return {
    id: row.id,
    reference: row.reference,
    accessToken: row.access_token || '',
    jobId: row.job_id,
    jobTitle: row.job_title,
    department: row.department || '',
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    city: row.city || '',
    nic: row.nic || '',
    education: row.education || '',
    experienceYears: row.experience_years || '',
    currentEmployer: row.current_employer || '',
    expectedSalary: row.expected_salary || '',
    availableFrom: row.available_from || '',
    linkedinUrl: row.linkedin_url || '',
    answers: Array.isArray(row.answers) ? row.answers : [],
    cvPath: row.cv_path || '',
    cvFilename: row.cv_filename || '',
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    amount: Number(row.amount || 0),
    currency: row.currency || 'LKR',
    paymentRef: row.payment_ref || '',
    receiptPath: row.receipt_path || '',
    receiptFilename: row.receipt_filename || '',
    bankTransferDate: row.bank_transfer_date || '',
    bankReference: row.bank_reference || '',
    bankPayerName: row.bank_payer_name || '',
    paidAt: row.paid_at || '',
    verifiedBy: row.verified_by || '',
    status: row.status,
    adminNotes: stripInterviewMarker(row.admin_notes),
    createdAt: row.created_at,
    smsStatus: row.sms_status || '',
    smsDetail: row.sms_detail || '',
    smsSentAt: row.sms_sent_at || '',
    payhereMethod: row.payhere_method || '',
    payhereCard: row.payhere_card || '',
    interviewDate: row.interview_date || fromNotes?.date || '',
    interviewStart: row.interview_start || fromNotes?.start || '',
    interviewEnd: row.interview_end || fromNotes?.end || '',
    interviewLocation: row.interview_location || fromNotes?.location || '',
  };
}

export async function listApplications(): Promise<JobApplication[]> {
  const { data, error } = await supabase
    .from('job_applications')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1000);
  if (error) {
    if (/job_applications|relation|schema cache/i.test(error.message)) {
      throw new Error('The job_applications table does not exist yet. Run supabase/migrations/20261213_careers.sql in Supabase.');
    }
    throw new Error(error.message);
  }
  return (data || []).map(mapApplication);
}

export async function updateApplication(
  id: string,
  patch: { status?: ApplicationStatus; adminNotes?: string },
): Promise<void> {
  const payload: Record<string, unknown> = {};
  if (patch.status !== undefined) payload.status = patch.status;
  if (patch.adminNotes !== undefined) {
    // Keep the hidden interview marker if the table has no interview_* columns yet.
    const { data: current } = await supabase.from('job_applications').select('admin_notes').eq('id', id).maybeSingle();
    const marker = extractInterviewMarkerBlock(current?.admin_notes);
    const cleaned = stripInterviewMarker(patch.adminNotes);
    payload.admin_notes = marker ? `${cleaned ? `${cleaned}\n` : ''}${marker}`.slice(0, 2000) : cleaned;
  }
  const { error } = await supabase.from('job_applications').update(payload).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function signedFileUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from('career-files').createSignedUrl(path, 300);
  if (error || !data?.signedUrl) throw new Error(error?.message || 'Could not open the file.');
  return data.signedUrl;
}

export async function reviewPayment(
  id: string,
  action: 'verify_payment' | 'reject_payment' | 'resend_sms' | 'send_unpaid_reminder',
  note: string,
): Promise<{ smsSent: boolean; smsDetail: string }> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Your staff session expired. Please sign in again.');
  const result = await postJson('/api/careers-admin', { action, id, note }, token);
  return { smsSent: Boolean(result?.smsSent), smsDetail: String(result?.smsDetail || '') };
}

export interface InterviewResult {
  id: string;
  reference: string;
  ok: boolean;
  detail: string;
}

/** Schedules an interview for the chosen applicants and SMSes each one. Sent in small batches (one SMS login each). */
export async function scheduleInterviews(
  ids: string[],
  slot: { date: string; startTime: string; endTime: string; location: string },
): Promise<InterviewResult[]> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Your staff session expired. Please sign in again.');
  const results: InterviewResult[] = [];
  for (let i = 0; i < ids.length; i += 5) {
    const batch = ids.slice(i, i + 5);
    const response = await postJson('/api/careers-admin', { action: 'schedule_interview', ids: batch, ...slot }, token);
    results.push(...((response?.results || []) as InterviewResult[]));
  }
  return results;
}

export async function deleteApplication(id: string): Promise<void> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Your staff session expired. Please sign in again.');
  await postJson('/api/careers-admin', { action: 'delete_application', id }, token);
}
