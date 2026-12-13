import { applyCors } from './_lib/cors.js';
import { toMobitelMsisdn } from './_lib/mobitelSms.js';
import {
  checkoutHash,
  checkoutUrl,
  formatPayHereAmount,
  payhereConfigured,
  payhereMissing,
  publicSiteUrl,
} from './_lib/payhere.js';
import {
  APPLICATION_FEE,
  CAREER_BUCKET,
  CareersError,
  clean,
  cleanLong,
  decodeFile,
  makeReference,
  makeToken,
  parseBody,
  restJson,
  uploadObject,
} from './_lib/careers.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function buildAnswers(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 30).map((item) => ({
    question: clean(item && item.question, 300),
    answer: cleanLong(item && item.answer, 2000),
  }));
}

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = parseBody(req);
    const method = body.paymentMethod === 'bank' ? 'bank' : body.paymentMethod === 'payhere' ? 'payhere' : '';
    if (!method) throw new CareersError('Choose PayHere or bank transfer for the LKR 1,000 application fee.');
    if (body.consent !== true) throw new CareersError('Please confirm the declaration before applying.');

    const jobId = clean(body.jobId, 60);
    const jobTitle = clean(body.jobTitle, 120);
    if (!/^[a-z0-9-]{2,60}$/.test(jobId) || !jobTitle) throw new CareersError('Choose a valid job to apply for.');

    const fullName = clean(body.fullName, 120);
    const email = clean(body.email, 160).toLowerCase();
    const phone = clean(body.phone, 30);
    if (fullName.length < 3) throw new CareersError('Enter your full name.');
    if (!EMAIL_RE.test(email)) throw new CareersError('Enter a valid email address.');
    if (!toMobitelMsisdn(phone)) throw new CareersError('Enter a valid Sri Lankan mobile number, e.g. 077 123 4567.');

    const answers = buildAnswers(body.answers);
    if (answers.length === 0 || answers.some((a) => !a.answer)) {
      throw new CareersError('Please answer every required question.');
    }

    const cv = decodeFile(body.cv, ['pdf', 'doc', 'docx'], 'Your CV');

    if (method === 'payhere' && !payhereConfigured()) {
      return res.status(200).json({
        configured: false,
        missing: payhereMissing(),
        message: 'Card payment is not switched on yet. Choose bank transfer or try again later.',
      });
    }

    const sinceHour = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const recent = await restJson(
      `job_applications?email=eq.${encodeURIComponent(email)}&created_at=gte.${encodeURIComponent(sinceHour)}&select=id`,
    );
    if (Array.isArray(recent) && recent.length >= 6) {
      throw new CareersError('Too many applications from this email in the last hour. Please try again later.', 429);
    }

    const existing = await restJson(
      `job_applications?email=eq.${encodeURIComponent(email)}&job_id=eq.${encodeURIComponent(jobId)}` +
        `&payment_status=in.(paid,under_review)&select=reference,payment_status&limit=1`,
    );
    if (Array.isArray(existing) && existing[0]) {
      throw new CareersError(
        `You already applied for this job (reference ${existing[0].reference}). No second fee is needed.`,
        409,
      );
    }

    const reference = makeReference();
    const accessToken = makeToken();
    const cvPath = `${reference}/cv-${makeToken().slice(0, 8)}.${cv.ext}`;
    await uploadObject(cvPath, cv.buffer, cv.contentType);

    await restJson('job_applications', {
      method: 'POST',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({
        reference,
        access_token: accessToken,
        job_id: jobId,
        job_title: jobTitle,
        department: clean(body.department, 80) || null,
        full_name: fullName,
        email,
        phone,
        city: clean(body.city, 80) || null,
        nic: clean(body.nic, 20) || null,
        education: clean(body.education, 120) || null,
        experience_years: clean(body.experienceYears, 40) || null,
        current_employer: clean(body.currentEmployer, 120) || null,
        expected_salary: clean(body.expectedSalary, 60) || null,
        available_from: clean(body.availableFrom, 60) || null,
        linkedin_url: clean(body.linkedinUrl, 200) || null,
        answers,
        cv_path: cvPath,
        cv_filename: cv.name,
        payment_method: method,
        payment_status: method === 'bank' ? 'awaiting_receipt' : 'pending',
        amount: APPLICATION_FEE,
        currency: 'LKR',
        status: 'pending_payment',
      }),
    });

    if (method === 'bank') {
      return res.status(200).json({ ok: true, method, reference, accessToken, bucket: CAREER_BUCKET });
    }

    const site = publicSiteUrl();
    const amount = formatPayHereAmount(APPLICATION_FEE);
    const nameParts = fullName.split(' ');
    return res.status(200).json({
      ok: true,
      method,
      configured: true,
      reference,
      accessToken,
      checkoutUrl: checkoutUrl(),
      fields: {
        merchant_id: process.env.PAYHERE_MERCHANT_ID || '',
        return_url: `${site}/careers/status?ref=${reference}&t=${accessToken}`,
        cancel_url: `${site}/careers/status?ref=${reference}&t=${accessToken}&cancelled=1`,
        notify_url: `${site}/api/payhere-notify`,
        first_name: nameParts[0] || fullName,
        last_name: nameParts.slice(1).join(' ') || nameParts[0] || fullName,
        email,
        phone,
        address: clean(body.city, 80) || 'Sri Lanka',
        city: clean(body.city, 80) || 'Colombo',
        country: 'Sri Lanka',
        order_id: reference,
        items: `WE 4 U job application fee - ${jobTitle}`.slice(0, 120),
        currency: 'LKR',
        amount,
        hash: checkoutHash(reference, amount, 'LKR'),
        custom_1: phone,
        custom_2: jobId,
      },
    });
  } catch (err) {
    if (err instanceof CareersError) return res.status(err.status).json({ error: err.message });
    const message = err instanceof Error ? err.message : 'Could not submit the application';
    return res.status(500).json({ error: message });
  }
}
