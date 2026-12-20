import React, { useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Button } from '../../components/common/Button';
import { ApplicationFeeNotice } from '../../components/public/ApplicationFeeNotice';
import { FormField, Input, Select, Textarea } from '../../components/common/FormField';
import {
  APPLICATION_FEE_LABEL,
  BANK_DETAILS,
  EDUCATION_LEVELS,
  EXPERIENCE_OPTIONS,
  GENERAL_QUESTIONS,
  JobQuestion,
  findJob,
} from '../../content/careers';
import {
  MAX_UPLOAD_BYTES,
  PaymentMethod,
  fileToUpload,
  redirectToPayHere,
  submitApplication,
  uploadBankReceipt,
} from '../../services/careersService';
import { useApp } from '../../context/AppContext';
import { ArrowLeft, ArrowRight, Banknote, CheckCircle2, Copy, CreditCard, FileUp, Lock, ShieldCheck } from 'lucide-react';

const STEP_TITLES = ['Your details', 'Questions & CV', 'Fee & payment'];

function checkFile(file: File | null, exts: string[], label: string): string {
  if (!file) return `${label} is required.`;
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!exts.includes(ext)) return `${label} must be ${exts.join(', ').toUpperCase()}.`;
  if (file.size > MAX_UPLOAD_BYTES) return `${label} must be under 3 MB.`;
  return '';
}

const FileInput: React.FC<{
  id: string;
  accept: string;
  file: File | null;
  onChange: (file: File | null) => void;
  error?: boolean;
}> = ({ id, accept, file, onChange, error }) => {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-brand border ${
        error ? 'border-red-500' : 'border-border-subtle'
      } bg-white`}
    >
      <button
        type="button"
        onClick={() => ref.current?.click()}
        className="inline-flex items-center gap-2 h-10 px-4 text-sm font-semibold rounded-brand bg-navy text-white hover:bg-navy-light"
      >
        <FileUp className="w-4 h-4" />
        Choose file
      </button>
      <span className="text-sm text-content-body truncate">{file ? file.name : 'No file selected'}</span>
      <input
        ref={ref}
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        onChange={(e) => onChange(e.target.files?.[0] || null)}
      />
    </div>
  );
};

export const CareerApplyPage: React.FC = () => {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const { addToast } = useApp();
  const job = findJob(jobId);

  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [created, setCreated] = useState<{ reference: string; accessToken: string } | null>(null);

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    city: '',
    nic: '',
    education: EDUCATION_LEVELS[2],
    experienceYears: EXPERIENCE_OPTIONS[0],
    currentEmployer: '',
    expectedSalary: '',
    availableFrom: '',
    linkedinUrl: '',
  });
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [method, setMethod] = useState<PaymentMethod>('payhere');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [transferDate, setTransferDate] = useState('');
  const [bankReference, setBankReference] = useState('');
  const [payerName, setPayerName] = useState('');
  const [consent, setConsent] = useState(false);
  const [copied, setCopied] = useState(false);

  const questions: JobQuestion[] = useMemo(() => (job ? [...GENERAL_QUESTIONS, ...job.questions] : []), [job]);

  if (!job) return <Navigate to="/careers" replace />;

  const setField = (key: keyof typeof form, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const validateStep1 = () => {
    const next: Record<string, string> = {};
    if (form.fullName.trim().length < 3) next.fullName = 'Enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) next.email = 'Enter a valid email address.';
    const digits = form.phone.replace(/\D/g, '');
    if (!(digits.length === 10 && digits.startsWith('0')) && !(digits.length === 11 && digits.startsWith('94')) && digits.length !== 9) {
      next.phone = 'Enter a Sri Lankan mobile number, e.g. 077 123 4567.';
    }
    if (!form.city.trim()) next.city = 'Enter your city or district.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep2 = () => {
    const next: Record<string, string> = {};
    questions.forEach((q) => {
      const value = (answers[q.id] || '').trim();
      if (!value && !q.optional) next[q.id] = 'Please answer this question.';
      else if (value && q.minLength && value.length < q.minLength) {
        next[q.id] = `Please write at least ${q.minLength} characters.`;
      }
    });
    const cvError = checkFile(cvFile, ['pdf', 'doc', 'docx'], 'Your CV');
    if (cvError) next.cv = cvError;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const validateStep3 = () => {
    const next: Record<string, string> = {};
    if (method === 'bank' && !receiptFile) next.receipt = 'Upload your bank receipt to continue.';
    if (method === 'bank' && receiptFile) {
      const receiptError = checkFile(receiptFile, ['jpg', 'jpeg', 'png', 'webp', 'pdf'], 'The bank receipt');
      if (receiptError) next.receipt = receiptError;
    }
    if (!consent) next.consent = 'Please confirm the declaration.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const goNext = () => {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    setErrors({});
    setStep((s) => Math.min(3, s + 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const goBack = () => {
    setErrors({});
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const copyAccount = async () => {
    try {
      await navigator.clipboard.writeText(BANK_DETAILS.accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard may be blocked; the number is visible anyway
    }
  };

  const handleSubmit = async () => {
    if (!validateStep3()) return;
    setSubmitError('');
    setSubmitting(true);
    try {
      let current = created;
      if (!current) {
        if (!cvFile) throw new Error('Please attach your CV on step 2.');
        const cv = await fileToUpload(cvFile);
        const result = await submitApplication({
          jobId: job.id,
          jobTitle: job.title,
          department: job.department,
          ...form,
          answers: questions.map((q) => ({
            question: q.label,
            answer: (answers[q.id] || '').trim() || 'Not provided',
          })),
          paymentMethod: method,
          consent: true,
          cv,
        });
        current = { reference: result.reference, accessToken: result.accessToken };
        setCreated(current);

        if (method === 'payhere') {
          if (!result.checkoutUrl || !result.fields) throw new Error('PayHere did not return a checkout session.');
          redirectToPayHere(result.checkoutUrl, result.fields);
          return;
        }
      }

      if (!receiptFile) throw new Error('Upload your bank receipt to continue.');
      const receipt = await fileToUpload(receiptFile);
      await uploadBankReceipt({
        reference: current.reference,
        accessToken: current.accessToken,
        receipt,
        transferDate,
        bankReference,
        payerName,
      });
      addToast('success', 'Receipt received', 'We will SMS you after the payment is verified.');
      navigate(`/careers/status?ref=${current.reference}&t=${current.accessToken}`);
    } catch (err) {
      setSubmitting(false);
      const message = err instanceof Error ? err.message : 'Something went wrong. Please try again.';
      setSubmitError(message);
      addToast('error', 'Application not completed', message);
    }
  };

  const renderQuestion = (q: JobQuestion) => {
    const value = answers[q.id] || '';
    const common = { id: `q-${q.id}`, value, error: Boolean(errors[q.id]) };
    const set = (v: string) => setAnswers((prev) => ({ ...prev, [q.id]: v }));
    return (
      <FormField key={q.id} id={`q-${q.id}`} label={q.label} required={!q.optional} error={errors[q.id]}>
        {q.type === 'textarea' ? (
          <Textarea {...common} rows={4} placeholder={q.placeholder} onChange={(e) => set(e.target.value)} maxLength={2000} />
        ) : q.type === 'select' ? (
          <Select {...common} onChange={(e) => set(e.target.value)}>
            <option value="">Select an option</option>
            {(q.options || []).map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </Select>
        ) : (
          <Input {...common} placeholder={q.placeholder} onChange={(e) => set(e.target.value)} maxLength={300} />
        )}
      </FormField>
    );
  };

  return (
    <div className="py-10 sm:py-16 bg-neutral-soft min-h-[70vh]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6">
        <Breadcrumbs items={[{ label: 'Careers', to: '/careers' }, { label: 'Apply' }]} className="mb-6" />

        <header className="mb-6">
          <span className="text-xs font-semibold uppercase tracking-wider text-mint-darker">{job.department}</span>
          <h1 className="text-3xl sm:text-4xl font-heading font-bold text-navy mt-1">Apply: {job.title}</h1>
          <p className="text-sm text-content-body mt-2">
            Application fee {APPLICATION_FEE_LABEL}. Your application is only submitted after payment is confirmed.
          </p>
          <ApplicationFeeNotice className="mt-4" />
        </header>

        <ol className="flex items-center gap-2 mb-6" aria-label="Progress">
          {STEP_TITLES.map((title, idx) => {
            const n = idx + 1;
            const active = step === n;
            const done = step > n;
            return (
              <li key={title} className="flex-1">
                <div
                  className={`flex items-center gap-2 px-3 py-2 rounded-brand border text-xs sm:text-sm font-semibold ${
                    active
                      ? 'bg-navy text-white border-navy'
                      : done
                      ? 'bg-mint-pale text-navy border-emerald-300'
                      : 'bg-white text-content-muted border-border-subtle'
                  }`}
                >
                  <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[11px]">
                    {done ? <CheckCircle2 className="w-4 h-4" /> : n}
                  </span>
                  <span className="truncate">{title}</span>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="bg-white rounded-brand-lg border border-border-subtle shadow-card p-5 sm:p-8 space-y-5">
          {submitError && (
            <div role="alert" className="p-3 bg-red-50 text-red-700 text-sm rounded-brand border border-red-200">
              {submitError}
            </div>
          )}

          {step === 1 && (
            <>
              <h2 className="text-xl font-heading font-bold text-navy">Your details</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField label="Full name" id="a-name" required error={errors.fullName}>
                  <Input id="a-name" value={form.fullName} error={Boolean(errors.fullName)} onChange={(e) => setField('fullName', e.target.value)} placeholder="As on your NIC" />
                </FormField>
                <FormField label="Mobile number" id="a-phone" required error={errors.phone} hint="We SMS your application result to this number">
                  <Input id="a-phone" type="tel" value={form.phone} error={Boolean(errors.phone)} onChange={(e) => setField('phone', e.target.value)} placeholder="07X XXX XXXX" />
                </FormField>
                <FormField label="Email address" id="a-email" required error={errors.email}>
                  <Input id="a-email" type="email" value={form.email} error={Boolean(errors.email)} onChange={(e) => setField('email', e.target.value)} placeholder="you@example.com" />
                </FormField>
                <FormField label="City / district" id="a-city" required error={errors.city}>
                  <Input id="a-city" value={form.city} error={Boolean(errors.city)} onChange={(e) => setField('city', e.target.value)} placeholder="e.g. Jaffna" />
                </FormField>
                <FormField label="NIC number" id="a-nic" hint="Optional now; needed if you are shortlisted">
                  <Input id="a-nic" value={form.nic} onChange={(e) => setField('nic', e.target.value)} maxLength={20} />
                </FormField>
                <FormField label="Highest education" id="a-edu" required>
                  <Select id="a-edu" value={form.education} onChange={(e) => setField('education', e.target.value)}>
                    {EDUCATION_LEVELS.map((level) => (
                      <option key={level} value={level}>{level}</option>
                    ))}
                  </Select>
                </FormField>
                <FormField label="Years of experience" id="a-exp" required>
                  <Select id="a-exp" value={form.experienceYears} onChange={(e) => setField('experienceYears', e.target.value)}>
                    {EXPERIENCE_OPTIONS.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </Select>
                </FormField>
                <FormField label="Current / last employer" id="a-emp">
                  <Input id="a-emp" value={form.currentEmployer} onChange={(e) => setField('currentEmployer', e.target.value)} />
                </FormField>
                <FormField label="Expected monthly salary (LKR)" id="a-sal">
                  <Input id="a-sal" value={form.expectedSalary} onChange={(e) => setField('expectedSalary', e.target.value)} placeholder="e.g. 150,000" />
                </FormField>
                <FormField label="Earliest start date" id="a-start">
                  <Input id="a-start" type="date" value={form.availableFrom} onChange={(e) => setField('availableFrom', e.target.value)} />
                </FormField>
                <FormField label="LinkedIn / portfolio link" id="a-link" className="sm:col-span-2">
                  <Input id="a-link" value={form.linkedinUrl} onChange={(e) => setField('linkedinUrl', e.target.value)} placeholder="https://" />
                </FormField>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="text-xl font-heading font-bold text-navy">Questions &amp; CV</h2>
              <p className="text-sm text-content-muted">The first four questions are for every role. The rest are for {job.title}.</p>
              <div className="space-y-5">{questions.map(renderQuestion)}</div>
              <FormField label="Upload your CV" id="a-cv" required error={errors.cv} hint="PDF, DOC or DOCX, up to 3 MB">
                <FileInput id="a-cv" accept=".pdf,.doc,.docx" file={cvFile} onChange={setCvFile} error={Boolean(errors.cv)} />
              </FormField>
            </>
          )}

          {step === 3 && (
            <>
              <h2 className="text-xl font-heading font-bold text-navy">Application fee &amp; payment</h2>
              <div className="p-4 rounded-brand bg-mint-pale border border-emerald-300/60 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-navy">Application fee</p>
                  <p className="text-xs text-content-body">Your application is successful only after this payment is confirmed.</p>
                </div>
                <span className="text-2xl font-heading font-bold text-navy whitespace-nowrap">{APPLICATION_FEE_LABEL}</span>
              </div>

              <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-3" disabled={Boolean(created)}>
                <legend className="sr-only">Payment method</legend>
                {([
                  { id: 'payhere', title: 'PayHere', sub: 'Card or online banking', icon: <CreditCard className="w-5 h-5" /> },
                  { id: 'bank', title: 'Bank transfer', sub: 'HNB deposit + upload receipt', icon: <Banknote className="w-5 h-5" /> },
                ] as const).map((option) => (
                  <label
                    key={option.id}
                    className={`flex items-center gap-3 p-4 rounded-brand border-2 cursor-pointer transition-colors ${
                      method === option.id ? 'border-navy bg-neutral-soft' : 'border-border-subtle hover:border-slate-300'
                    } ${created ? 'opacity-60 cursor-not-allowed' : ''}`}
                  >
                    <input
                      type="radio"
                      name="payment-method"
                      className="sr-only"
                      checked={method === option.id}
                      onChange={() => setMethod(option.id)}
                    />
                    <span className="text-navy">{option.icon}</span>
                    <span>
                      <span className="block font-heading font-bold text-navy">{option.title}</span>
                      <span className="block text-xs text-content-muted">{option.sub}</span>
                    </span>
                  </label>
                ))}
              </fieldset>

              {method === 'payhere' ? (
                <div className="p-4 rounded-brand bg-neutral-soft border border-border-subtle text-sm text-content-body flex gap-3">
                  <Lock className="w-5 h-5 text-navy flex-shrink-0 mt-0.5" />
                  <p>
                    You will be redirected to PayHere to pay {APPLICATION_FEE_LABEL}. Card details are entered on PayHere, never on this site.
                    After PayHere confirms, we SMS you from <strong>WE 4 U</strong>.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="p-4 rounded-brand bg-neutral-soft border border-border-subtle text-sm space-y-1.5">
                    <p className="font-heading font-bold text-navy">Transfer {APPLICATION_FEE_LABEL} to:</p>
                    <dl className="grid grid-cols-[120px_1fr] gap-y-1">
                      <dt className="text-content-muted">Bank</dt><dd className="font-semibold text-navy">{BANK_DETAILS.bank}</dd>
                      <dt className="text-content-muted">Account no.</dt>
                      <dd className="font-semibold text-navy flex items-center gap-2">
                        {BANK_DETAILS.accountNumber}
                        <button type="button" onClick={copyAccount} className="inline-flex items-center gap-1 text-xs font-semibold text-navy border border-border-subtle rounded px-2 py-0.5 hover:bg-white">
                          <Copy className="w-3 h-3" />
                          {copied ? 'Copied' : 'Copy'}
                        </button>
                      </dd>
                      <dt className="text-content-muted">Account name</dt><dd className="font-semibold text-navy">{BANK_DETAILS.accountName}</dd>
                      <dt className="text-content-muted">Branch</dt><dd className="font-semibold text-navy">{BANK_DETAILS.branch}</dd>
                    </dl>
                    <p className="text-xs text-content-muted pt-1">
                      Use your name as the payment reference. After paying, upload the receipt below. This is required.
                    </p>
                  </div>

                  <FormField label="Bank receipt" id="a-receipt" required error={errors.receipt} hint="Photo (JPG, PNG, WEBP) or PDF, up to 3 MB">
                    <FileInput id="a-receipt" accept=".jpg,.jpeg,.png,.webp,.pdf" file={receiptFile} onChange={setReceiptFile} error={Boolean(errors.receipt)} />
                  </FormField>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <FormField label="Transfer date" id="a-tdate">
                      <Input id="a-tdate" type="date" value={transferDate} onChange={(e) => setTransferDate(e.target.value)} />
                    </FormField>
                    <FormField label="Bank reference no." id="a-bref">
                      <Input id="a-bref" value={bankReference} onChange={(e) => setBankReference(e.target.value)} maxLength={60} />
                    </FormField>
                    <FormField label="Payer name" id="a-payer">
                      <Input id="a-payer" value={payerName} onChange={(e) => setPayerName(e.target.value)} maxLength={120} />
                    </FormField>
                  </div>
                  <p className="text-xs text-content-muted flex items-start gap-2">
                    <ShieldCheck className="w-4 h-4 text-navy flex-shrink-0" />
                    Bank applications are confirmed after our team verifies the receipt. You will receive an SMS from WE 4 U.
                  </p>
                </div>
              )}

              {created && method === 'bank' && (
                <div className="p-3 rounded-brand bg-amber-50 border border-amber-200 text-sm text-amber-950">
                  Your application <strong>{created.reference}</strong> is saved but not complete. Upload your receipt and press the button
                  below to finish.
                </div>
              )}

              <label className="flex items-start gap-3 text-sm text-content-body cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-border-subtle"
                />
                <span>
                  I confirm the information is true, I accept the {APPLICATION_FEE_LABEL} application fee, and I agree that WE 4 U (PVT) LTD may
                  store my CV and details to assess my application (see the{' '}
                  <Link to="/privacy-policy" className="underline font-semibold text-navy">Privacy Policy</Link>).
                </span>
              </label>
              {errors.consent && <p className="text-xs text-red-600 font-medium">{errors.consent}</p>}
            </>
          )}

          <div className="pt-4 border-t border-border-subtle flex items-center justify-between gap-3">
            {step > 1 && !created ? (
              <Button type="button" variant="outline" size="md" onClick={goBack} leftIcon={<ArrowLeft className="w-4 h-4" />} disabled={submitting}>
                Back
              </Button>
            ) : (
              <Button to="/careers" variant="ghost" size="md">
                All jobs
              </Button>
            )}

            {step < 3 ? (
              <Button type="button" variant="primary" size="md" onClick={goNext} rightIcon={<ArrowRight className="w-4 h-4" />}>
                Continue
              </Button>
            ) : (
              <Button type="button" variant="primary" size="lg" onClick={handleSubmit} isLoading={submitting}>
                {method === 'payhere'
                  ? `Pay ${APPLICATION_FEE_LABEL} with PayHere`
                  : created
                  ? 'Upload receipt & finish'
                  : 'Submit application & receipt'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
