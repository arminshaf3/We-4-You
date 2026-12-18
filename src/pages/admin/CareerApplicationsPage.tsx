import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { PageHeader } from '../../components/admin/PageHeader';
import { DataTable, Column } from '../../components/common/DataTable';
import { StatusBadge } from '../../components/common/StatusBadge';
import { Button } from '../../components/common/Button';
import { Modal } from '../../components/common/Modal';
import { Input, Select, Textarea } from '../../components/common/FormField';
import { useApp } from '../../context/AppContext';
import { JOBS } from '../../content/careers';
import {
  ApplicationStatus,
  InterviewResult,
  JobApplication,
  deleteApplication,
  listApplications,
  reviewPayment,
  scheduleInterviews,
  signedFileUrl,
  updateApplication,
} from '../../services/careersService';
import { buildInterviewSms, interviewDateLabel, interviewTimeLabel } from '../../content/interviewSms';
import { BadgeCheck, CalendarClock, Download, FileText, Receipt, RefreshCw, Trash2, XCircle } from 'lucide-react';

type Tab = 'verify' | 'paid' | 'unpaid' | 'all';

const PIPELINE: { value: ApplicationStatus; label: string }[] = [
  { value: 'submitted', label: 'Submitted' },
  { value: 'reviewing', label: 'Reviewing' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'interview', label: 'Interview' },
  { value: 'offered', label: 'Offered' },
  { value: 'hired', label: 'Hired' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
];

function formatDate(value: string) {
  if (!value) return '-';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

export const CareerApplicationsPage: React.FC = () => {
  const { addToast } = useApp();
  const [rows, setRows] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [tab, setTab] = useState<Tab>('verify');
  const [jobFilter, setJobFilter] = useState('all');
  const [query, setQuery] = useState('');

  const [selected, setSelected] = useState<JobApplication | null>(null);
  const [note, setNote] = useState('');
  const [pipeline, setPipeline] = useState<ApplicationStatus>('submitted');
  const [busy, setBusy] = useState('');

  // Interview scheduling (bulk)
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [slotDate, setSlotDate] = useState('');
  const [slotStart, setSlotStart] = useState('');
  const [slotEnd, setSlotEnd] = useState('');
  const [slotLocation, setSlotLocation] = useState('');
  const [scheduling, setScheduling] = useState(false);
  const [scheduleError, setScheduleError] = useState('');
  const [scheduleResults, setScheduleResults] = useState<InterviewResult[] | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await listApplications());
      setLoadError('');
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load applications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(
    () => ({
      verify: rows.filter((r) => r.paymentStatus === 'under_review').length,
      paid: rows.filter((r) => r.paymentStatus === 'paid').length,
      unpaid: rows.filter((r) => r.paymentStatus !== 'paid' && r.paymentStatus !== 'under_review').length,
      all: rows.length,
    }),
    [rows],
  );

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (tab === 'verify' && r.paymentStatus !== 'under_review') return false;
      if (tab === 'paid' && r.paymentStatus !== 'paid') return false;
      if (tab === 'unpaid' && (r.paymentStatus === 'paid' || r.paymentStatus === 'under_review')) return false;
      if (jobFilter !== 'all' && r.jobId !== jobFilter) return false;
      if (q && !`${r.fullName} ${r.email} ${r.phone} ${r.reference} ${r.jobTitle}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [rows, tab, jobFilter, query]);

  const eligible = useMemo(() => visible.filter((r) => r.paymentStatus === 'paid'), [visible]);
  const chosen = useMemo(() => rows.filter((r) => checked.has(r.id) && r.paymentStatus === 'paid'), [rows, checked]);
  const allEligibleChecked = eligible.length > 0 && eligible.every((r) => checked.has(r.id));

  const toggleChecked = (id: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const toggleAll = () =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (allEligibleChecked) eligible.forEach((r) => next.delete(r.id));
      else eligible.forEach((r) => next.add(r.id));
      return next;
    });

  const slot = { date: slotDate, start: slotStart, end: slotEnd, location: slotLocation };
  const slotComplete = Boolean(slotDate && slotStart && slotEnd && slotLocation.trim().length >= 3);
  const preview =
    slotComplete && chosen[0]
      ? buildInterviewSms({ jobTitle: chosen[0].jobTitle, reference: chosen[0].reference }, slot)
      : null;

  const openSchedule = () => {
    setScheduleError('');
    setScheduleResults(null);
    setScheduleOpen(true);
  };

  const handleSchedule = async () => {
    setScheduleError('');
    if (!slotComplete) {
      setScheduleError('Fill in the date, start and end time, and venue.');
      return;
    }
    if (slotEnd <= slotStart) {
      setScheduleError('The end time must be after the start time.');
      return;
    }
    setScheduling(true);
    try {
      const results = await scheduleInterviews(
        chosen.map((r) => r.id),
        { date: slotDate, startTime: slotStart, endTime: slotEnd, location: slotLocation.trim() },
      );
      setScheduleResults(results);
      const sent = results.filter((r) => r.ok).length;
      addToast(
        sent === results.length ? 'success' : 'error',
        'Interviews scheduled',
        `${sent} of ${results.length} applicants were notified by SMS.`,
      );
      setChecked(new Set());
      await load();
    } catch (err) {
      setScheduleError(err instanceof Error ? err.message : 'Could not schedule the interviews.');
    } finally {
      setScheduling(false);
    }
  };

  const open = (row: JobApplication) => {
    setSelected(row);
    setNote(row.adminNotes);
    setPipeline(row.status === 'pending_payment' || row.status === 'payment_review' ? 'submitted' : row.status);
  };

  const refreshSelected = async (id: string) => {
    const fresh = await listApplications();
    setRows(fresh);
    setSelected(fresh.find((r) => r.id === id) || null);
  };

  const openFile = async (path: string) => {
    try {
      window.open(await signedFileUrl(path), '_blank', 'noopener,noreferrer');
    } catch (err) {
      addToast('error', 'Could not open file', err instanceof Error ? err.message : 'Try again.');
    }
  };

  const handleResendSms = async () => {
    if (!selected) return;
    setBusy('resend_sms');
    try {
      const result = await reviewPayment(selected.id, 'resend_sms', '');
      addToast(result.smsSent ? 'success' : 'error', result.smsSent ? 'SMS sent' : 'SMS not sent', result.smsDetail || '');
      await refreshSelected(selected.id);
    } catch (err) {
      addToast('error', 'Could not send', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setBusy('');
    }
  };

  const handleUnpaidReminder = async () => {
    if (!selected) return;
    if (!window.confirm(`Send an SMS to ${selected.phone} saying the payment is not verified (with a link to pay again and the WhatsApp number)?`)) return;
    setBusy('send_unpaid_reminder');
    try {
      const result = await reviewPayment(selected.id, 'send_unpaid_reminder', '');
      addToast(result.smsSent ? 'success' : 'error', result.smsSent ? 'Reminder sent' : 'SMS not sent', result.smsDetail || '');
      await refreshSelected(selected.id);
    } catch (err) {
      addToast('error', 'Could not send', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setBusy('');
    }
  };

  const handleDelete = async (row: JobApplication) => {
    if (
      !window.confirm(
        `Delete application ${row.reference} for ${row.fullName}?\n\nThis permanently removes the application, CV and receipt. This cannot be undone.`,
      )
    ) {
      return;
    }
    setBusy(`delete:${row.id}`);
    try {
      await deleteApplication(row.id);
      addToast('success', 'Application deleted', `${row.reference} has been removed.`);
      if (selected?.id === row.id) setSelected(null);
      await load();
    } catch (err) {
      addToast('error', 'Could not delete', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setBusy('');
    }
  };

  const handlePayment = async (action: 'verify_payment' | 'reject_payment') => {
    if (!selected) return;
    if (action === 'reject_payment' && !window.confirm('Reject this receipt? The applicant gets an SMS asking them to upload it again.')) return;
    setBusy(action);
    try {
      const result = await reviewPayment(selected.id, action, note.trim());
      addToast(
        'success',
        action === 'verify_payment' ? 'Payment verified' : 'Receipt rejected',
        result.smsSent ? 'The applicant was notified by SMS.' : `Saved, but the SMS was not sent: ${result.smsDetail || 'check the Mobitel settings'}`,
      );
      await refreshSelected(selected.id);
    } catch (err) {
      addToast('error', 'Action failed', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setBusy('');
    }
  };

  const handleSave = async () => {
    if (!selected) return;
    setBusy('save');
    try {
      await updateApplication(selected.id, {
        adminNotes: note,
        ...(selected.paymentStatus === 'paid' ? { status: pipeline } : {}),
      });
      addToast('success', 'Saved', 'Application updated.');
      await refreshSelected(selected.id);
    } catch (err) {
      addToast('error', 'Could not save', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setBusy('');
    }
  };

  const columns: Column<JobApplication>[] = [
    {
      key: 'select',
      header: (
        <input
          type="checkbox"
          aria-label="Select all paid applicants in this list"
          checked={allEligibleChecked}
          disabled={eligible.length === 0}
          onChange={toggleAll}
          className="w-4 h-4 accent-[#0B1F3A]"
        />
      ),
      className: 'w-10',
      render: (r) => (
        <input
          type="checkbox"
          aria-label={`Select ${r.fullName}`}
          title={r.paymentStatus === 'paid' ? 'Select for interview' : 'Only paid applications can be scheduled'}
          checked={checked.has(r.id)}
          disabled={r.paymentStatus !== 'paid'}
          onChange={() => toggleChecked(r.id)}
          className="w-4 h-4 accent-[#0B1F3A]"
        />
      ),
    },
    {
      key: 'applicant',
      header: 'Applicant',
      render: (r) => (
        <div>
          <span className="font-heading font-bold text-navy text-sm block">{r.fullName}</span>
          <span className="text-xs text-content-muted block">{r.email}</span>
          <span className="text-xs text-content-muted">{r.phone}</span>
        </div>
      ),
    },
    {
      key: 'job',
      header: 'Role',
      render: (r) => (
        <div>
          <span className="text-sm font-semibold text-navy block">{r.jobTitle}</span>
          <span className="text-xs text-content-muted">{r.reference}</span>
        </div>
      ),
    },
    {
      key: 'payment',
      header: 'Fee (LKR 1,000)',
      render: (r) => (
        <div className="space-y-1">
          <StatusBadge status={r.paymentStatus} size="sm" />
          <span className="block text-xs text-content-muted capitalize">{r.paymentMethod === 'bank' ? 'Bank transfer' : 'PayHere'}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Stage',
      render: (r) => (
        <div className="space-y-1">
          <StatusBadge status={r.status} size="sm" />
          {r.interviewDate && (
            <span className="block text-xs text-content-muted">
              {interviewDateLabel(r.interviewDate)}, {interviewTimeLabel(r.interviewStart)}-{interviewTimeLabel(r.interviewEnd)}
            </span>
          )}
        </div>
      ),
    },
    { key: 'date', header: 'Applied', render: (r) => <span className="text-xs text-content-muted">{formatDate(r.createdAt)}</span> },
    {
      key: 'actions',
      header: 'Action',
      className: 'text-right',
      render: (r) => (
        <div className="inline-flex items-center gap-2 justify-end">
          <Button variant="outline" size="sm" onClick={() => open(r)}>
            {r.paymentStatus === 'under_review' ? 'Verify' : 'View'}
          </Button>
          <Button
            variant="danger"
            size="sm"
            leftIcon={<Trash2 className="w-3.5 h-3.5" />}
            isLoading={busy === `delete:${r.id}`}
            onClick={() => void handleDelete(r)}
            aria-label={`Delete ${r.reference}`}
          >
            Delete
          </Button>
        </div>
      ),
    },
  ];

  const tabs: { id: Tab; label: string }[] = [
    { id: 'verify', label: `Receipts to verify (${counts.verify})` },
    { id: 'paid', label: `Paid applications (${counts.paid})` },
    { id: 'unpaid', label: `Unpaid / incomplete (${counts.unpaid})` },
    { id: 'all', label: `All (${counts.all})` },
  ];

  return (
    <div>
      <PageHeader
        title="Job Applications"
        description="Applicants for careers at WE 4 U. Only paid or verified applications count as submitted."
        actions={
          <Button variant="outline" size="md" onClick={() => void load()} leftIcon={<RefreshCw className="w-4 h-4" />}>
            Refresh
          </Button>
        }
      />

      {loadError && (
        <div role="alert" className="mb-4 p-4 rounded-brand bg-red-50 border border-red-200 text-sm text-red-800">
          {loadError}
        </div>
      )}

      <div className="flex flex-wrap gap-2 mb-4" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 text-sm font-semibold rounded-full border transition-colors ${
              tab === t.id ? 'bg-navy text-white border-navy' : 'bg-white text-navy border-border-subtle hover:border-navy'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, email, phone, reference" aria-label="Search applications" />
        <Select value={jobFilter} onChange={(e) => setJobFilter(e.target.value)} aria-label="Filter by role">
          <option value="all">All roles</option>
          {JOBS.map((job) => (
            <option key={job.id} value={job.id}>{job.title}</option>
          ))}
        </Select>
      </div>

      {chosen.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 p-3 rounded-brand bg-navy text-white">
          <span className="text-sm font-semibold">
            {chosen.length} applicant{chosen.length === 1 ? '' : 's'} selected
          </span>
          <div className="flex gap-2">
            <Button variant="outline-white" size="sm" onClick={() => setChecked(new Set())}>
              Clear
            </Button>
            <Button variant="mint" size="sm" leftIcon={<CalendarClock className="w-4 h-4" />} onClick={openSchedule}>
              Schedule interview &amp; send SMS
            </Button>
          </div>
        </div>
      )}

      <DataTable
        columns={columns}
        data={visible}
        keyExtractor={(r) => r.id}
        isLoading={loading}
        emptyTitle="No applications here"
        emptyDescription="Applications appear when someone applies on the public Careers page."
      />

      <Modal
        isOpen={scheduleOpen}
        onClose={() => !scheduling && setScheduleOpen(false)}
        title="Schedule interview"
        description={`${chosen.length || scheduleResults?.length || 0} applicant(s) will receive an SMS from WE 4 U`}
        maxWidth="2xl"
      >
        {scheduleResults ? (
          <div className="space-y-3 text-sm">
            <p className="font-semibold text-navy">
              {scheduleResults.filter((r) => r.ok).length} of {scheduleResults.length} notified by SMS
            </p>
            <ul className="space-y-1.5">
              {scheduleResults.map((r) => (
                <li
                  key={r.id}
                  className={`p-2.5 rounded-brand border text-xs ${r.ok ? 'border-emerald-200 bg-mint-pale text-emerald-900' : 'border-red-200 bg-red-50 text-red-800'}`}
                >
                  <strong>{r.reference || r.id}</strong>: {r.ok ? 'Interview scheduled and SMS sent.' : r.detail}
                </li>
              ))}
            </ul>
            <div className="flex justify-end">
              <Button variant="primary" size="md" onClick={() => setScheduleOpen(false)}>
                Done
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block text-xs font-semibold text-content-muted">
                Interview date
                <Input type="date" value={slotDate} onChange={(e) => setSlotDate(e.target.value)} className="mt-1" />
              </label>
              <label className="block text-xs font-semibold text-content-muted">
                From (time)
                <Input type="time" value={slotStart} onChange={(e) => setSlotStart(e.target.value)} className="mt-1" />
              </label>
              <label className="block text-xs font-semibold text-content-muted">
                To (time)
                <Input type="time" value={slotEnd} onChange={(e) => setSlotEnd(e.target.value)} className="mt-1" />
              </label>
            </div>
            <label className="block text-xs font-semibold text-content-muted">
              Venue / how to attend
              <Input
                value={slotLocation}
                onChange={(e) => setSlotLocation(e.target.value)}
                placeholder="e.g. WE 4 U office, Jaffna  |  By phone  |  Online (we will call)"
                maxLength={120}
                className="mt-1"
              />
            </label>

            <div>
              <p className="text-xs font-semibold text-content-muted mb-1">
                SMS the applicant will receive{chosen[0] ? ` (example for ${chosen[0].fullName})` : ''}
              </p>
              <div className="p-3 rounded-brand bg-slate-100 border border-slate-200 text-navy text-sm leading-relaxed min-h-[64px]">
                {preview ? (
                  preview.text
                ) : (
                  <span className="text-content-muted">
                    WE 4 U: Interview for &lt;position&gt; on &lt;day date&gt;, &lt;from&gt;-&lt;to&gt;. Venue: &lt;venue&gt;. Ref &lt;reference&gt;. Call 0770776666.
                  </span>
                )}
              </div>
              <p className="text-[11px] text-content-muted mt-1">
                {preview ? `${preview.text.length}/160 characters. ` : ''}
                Sender name: WE 4 U. Each applicant gets their own position and reference.
                {preview?.venueShortened ? ' The venue was shortened to fit one SMS.' : ''}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-content-muted mb-1">Recipients</p>
              <ul className="max-h-40 overflow-y-auto space-y-1 text-xs">
                {chosen.map((r) => (
                  <li key={r.id} className="flex justify-between gap-3 p-2 rounded-brand border border-border-subtle">
                    <span className="font-semibold text-navy">{r.fullName} <span className="font-normal text-content-muted">({r.jobTitle})</span></span>
                    <span className="text-content-muted">{r.phone}</span>
                  </li>
                ))}
              </ul>
            </div>

            {scheduleError && (
              <p role="alert" className="text-sm text-red-600 font-medium">{scheduleError}</p>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="md" onClick={() => setScheduleOpen(false)} disabled={scheduling}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="md"
                leftIcon={<CalendarClock className="w-4 h-4" />}
                isLoading={scheduling}
                disabled={!slotComplete || chosen.length === 0}
                onClick={() => void handleSchedule()}
              >
                Send to {chosen.length} applicant{chosen.length === 1 ? '' : 's'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.fullName} - ${selected.jobTitle}` : 'Application'}
        description={selected ? `${selected.reference} - applied ${formatDate(selected.createdAt)}` : undefined}
        maxWidth="2xl"
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={selected.paymentStatus} />
              <StatusBadge status={selected.status} />
            </div>

            <section className="p-4 rounded-brand bg-neutral-soft border border-border-subtle space-y-2">
              <h3 className="font-heading font-bold text-navy">Application fee</h3>
              <p>
                {selected.currency} {selected.amount.toFixed(2)} by{' '}
                <strong>{selected.paymentMethod === 'bank' ? 'bank transfer (HNB)' : 'PayHere'}</strong>
                {selected.paidAt && <> - paid {formatDate(selected.paidAt)}</>}
                {selected.paymentRef && <> - {selected.paymentMethod === 'bank' ? 'ref' : 'PayHere payment ID'} {selected.paymentRef}</>}
                {selected.paymentMethod === 'payhere' && selected.payhereMethod && <> - {selected.payhereMethod}{selected.payhereCard ? ` ${selected.payhereCard}` : ''}</>}
              </p>
              {selected.paymentStatus === 'paid' && (
                <p className="text-xs text-content-muted">
                  {selected.paymentMethod === 'payhere'
                    ? 'Confirmed automatically by a signed PayHere callback.'
                    : `Verified manually by ${selected.verifiedBy || 'staff'} from the uploaded bank receipt.`}
                </p>
              )}
              {(selected.smsStatus || selected.paymentStatus === 'paid') && (
                <p className={`text-xs ${selected.smsStatus === 'failed' ? 'text-red-700 font-semibold' : 'text-content-muted'}`}>
                  SMS: {selected.smsStatus ? `${selected.smsStatus} - ${selected.smsDetail}${selected.smsSentAt ? ` (${formatDate(selected.smsSentAt)})` : ''}` : 'no SMS logged yet'}
                </p>
              )}
              {selected.paymentMethod === 'bank' && (
                <p className="text-xs text-content-muted">
                  Transfer date: {selected.bankTransferDate || '-'} | Bank ref: {selected.bankReference || '-'} | Payer: {selected.bankPayerName || '-'}
                </p>
              )}
              {selected.verifiedBy && <p className="text-xs text-content-muted">Reviewed by {selected.verifiedBy}</p>}

              <div className="flex flex-wrap gap-2 pt-1">
                {selected.receiptPath && (
                  <Button variant="outline" size="sm" leftIcon={<Receipt className="w-4 h-4" />} onClick={() => void openFile(selected.receiptPath)}>
                    View bank receipt
                  </Button>
                )}
                {selected.paymentStatus !== 'paid' && (selected.paymentMethod === 'payhere' || selected.receiptPath) && (
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<BadgeCheck className="w-4 h-4" />}
                    isLoading={busy === 'verify_payment'}
                    onClick={() => void handlePayment('verify_payment')}
                  >
                    Mark paid &amp; send SMS
                  </Button>
                )}
                {!['paid', 'under_review'].includes(selected.paymentStatus) && (
                  <Button
                    variant="danger"
                    size="sm"
                    leftIcon={<XCircle className="w-4 h-4" />}
                    isLoading={busy === 'send_unpaid_reminder'}
                    onClick={() => void handleUnpaidReminder()}
                  >
                    Not paid - SMS customer
                  </Button>
                )}
                {['paid', 'under_review', 'rejected'].includes(selected.paymentStatus) && (
                  <Button variant="outline" size="sm" isLoading={busy === 'resend_sms'} onClick={() => void handleResendSms()}>
                    Resend SMS
                  </Button>
                )}
                {selected.paymentStatus === 'paid' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.open(`/i/${selected.reference}/${selected.accessToken}`, '_blank', 'noopener,noreferrer')}
                  >
                    View invoice
                  </Button>
                )}
                {selected.paymentStatus === 'under_review' && (
                  <Button
                    variant="danger"
                    size="sm"
                    leftIcon={<XCircle className="w-4 h-4" />}
                    isLoading={busy === 'reject_payment'}
                    onClick={() => void handlePayment('reject_payment')}
                  >
                    Reject receipt
                  </Button>
                )}
              </div>
              {selected.paymentMethod === 'payhere' && selected.paymentStatus !== 'paid' && (
                <p className="text-xs text-amber-800">
                  PayHere applications are marked paid automatically. Only use manual approval after checking the PayHere dashboard.
                </p>
              )}
            </section>

            <section className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2">
              <h3 className="sm:col-span-2 font-heading font-bold text-navy">Applicant</h3>
              {[
                ['Email', selected.email],
                ['Mobile', selected.phone],
                ['City', selected.city],
                ['NIC', selected.nic],
                ['Education', selected.education],
                ['Experience', selected.experienceYears],
                ['Current / last employer', selected.currentEmployer],
                ['Expected salary (LKR)', selected.expectedSalary],
                ['Earliest start', selected.availableFrom],
                ['LinkedIn / portfolio', selected.linkedinUrl],
              ].map(([label, value]) => (
                <p key={label}>
                  <span className="text-content-muted">{label}: </span>
                  <span className="font-semibold text-navy break-words">{value || '-'}</span>
                </p>
              ))}
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="font-heading font-bold text-navy">Answers</h3>
                {selected.cvPath && (
                  <Button variant="outline" size="sm" leftIcon={<Download className="w-4 h-4" />} onClick={() => void openFile(selected.cvPath)}>
                    Download CV
                  </Button>
                )}
              </div>
              {selected.cvFilename && (
                <p className="text-xs text-content-muted flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" /> {selected.cvFilename}
                </p>
              )}
              {selected.answers.map((a, idx) => (
                <div key={idx} className="p-3 rounded-brand border border-border-subtle bg-white">
                  <p className="text-xs font-semibold text-content-muted">{a.question}</p>
                  <p className="mt-1 text-navy whitespace-pre-wrap">{a.answer}</p>
                </div>
              ))}
            </section>

            <section className="space-y-3 border-t border-border-subtle pt-4">
              <h3 className="font-heading font-bold text-navy">Hiring stage &amp; notes</h3>
              <Select
                value={pipeline}
                onChange={(e) => setPipeline(e.target.value as ApplicationStatus)}
                disabled={selected.paymentStatus !== 'paid'}
                aria-label="Hiring stage"
              >
                {PIPELINE.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </Select>
              {selected.paymentStatus !== 'paid' && (
                <p className="text-xs text-content-muted">The hiring stage unlocks after the application fee is confirmed.</p>
              )}
              <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="Internal notes (not shown to the applicant)" />
              <div className="flex flex-wrap justify-between gap-2">
                <Button
                  variant="danger"
                  size="md"
                  leftIcon={<Trash2 className="w-4 h-4" />}
                  isLoading={busy === `delete:${selected.id}`}
                  onClick={() => void handleDelete(selected)}
                >
                  Delete application
                </Button>
                <Button variant="primary" size="md" isLoading={busy === 'save'} onClick={() => void handleSave()}>
                  Save changes
                </Button>
              </div>
            </section>
          </div>
        )}
      </Modal>
    </div>
  );
};
