import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Button } from '../../components/common/Button';
import { ApplicationFeeNotice } from '../../components/public/ApplicationFeeNotice';
import { FormField, Input } from '../../components/common/FormField';
import { APPLICATION_FEE_LABEL, BANK_DETAILS, SUPPORT_WHATSAPP } from '../../content/careers';
import {
  ApplicationStatusResult,
  MAX_UPLOAD_BYTES,
  fetchApplicationStatus,
  fileToUpload,
  payExistingApplication,
  uploadBankReceipt,
} from '../../services/careersService';
import { AlertTriangle, CheckCircle2, Clock, CreditCard, FileUp, Loader2, XCircle } from 'lucide-react';

export const CareerStatusPage: React.FC = () => {
  const [params] = useSearchParams();
  const reference = params.get('ref') || '';
  const token = params.get('t') || '';
  const cancelled = params.get('cancelled') === '1';

  const [data, setData] = useState<ApplicationStatusResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [polls, setPolls] = useState(0);
  const timer = useRef<number | undefined>(undefined);

  const [receipt, setReceipt] = useState<File | null>(null);
  const [payerName, setPayerName] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const load = useCallback(async () => {
    try {
      const result = await fetchApplicationStatus(reference, token);
      setData(result);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your application.');
    } finally {
      setLoading(false);
    }
  }, [reference, token]);

  useEffect(() => {
    if (!reference || !token) {
      setLoading(false);
      setError('This link is incomplete. Open the link from your SMS or the page you were redirected from.');
      return;
    }
    void load();
  }, [reference, token, load]);

  // PayHere confirms asynchronously; poll for up to ~90 seconds after redirect.
  useEffect(() => {
    if (!data || data.paymentMethod !== 'payhere' || data.paymentStatus !== 'pending' || cancelled || polls >= 30) return;
    timer.current = window.setTimeout(() => {
      setPolls((n) => n + 1);
      void load();
    }, 3000);
    return () => window.clearTimeout(timer.current);
  }, [data, polls, cancelled, load]);

  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState('');

  const handlePayAgain = async () => {
    setPayError('');
    setPaying(true);
    try {
      await payExistingApplication(reference, token);
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'Could not open PayHere.');
      setPaying(false);
    }
  };

  const handleReceipt = async () => {
    setUploadError('');
    if (!receipt) {
      setUploadError('Choose your bank receipt first.');
      return;
    }
    const ext = (receipt.name.split('.').pop() || '').toLowerCase();
    if (!['jpg', 'jpeg', 'png', 'webp', 'pdf'].includes(ext)) {
      setUploadError('Receipt must be JPG, PNG, WEBP or PDF.');
      return;
    }
    if (receipt.size > MAX_UPLOAD_BYTES) {
      setUploadError('Receipt must be under 3 MB.');
      return;
    }
    setUploading(true);
    try {
      await uploadBankReceipt({ reference, accessToken: token, receipt: await fileToUpload(receipt), payerName });
      setReceipt(null);
      await load();
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const paid = data?.paymentStatus === 'paid';
  const review = data?.paymentStatus === 'under_review';
  const needsReceipt = data && (data.paymentStatus === 'awaiting_receipt' || data.paymentStatus === 'rejected');
  const waitingPayHere = data?.paymentMethod === 'payhere' && data.paymentStatus === 'pending' && !cancelled;
  const failed = data?.paymentStatus === 'failed' || (data?.paymentMethod === 'payhere' && data.paymentStatus === 'pending' && cancelled);

  return (
    <div className="py-10 sm:py-16 bg-neutral-soft min-h-[60vh]">
      <div className="max-w-2xl mx-auto px-4 sm:px-6">
        <Breadcrumbs items={[{ label: 'Careers', to: '/careers' }, { label: 'Application status' }]} className="mb-6" />

        <div className="bg-white rounded-brand-lg border border-border-subtle shadow-card p-6 sm:p-8 space-y-5">
          {loading && (
            <div className="flex items-center gap-3 text-content-body">
              <Loader2 className="w-5 h-5 animate-spin" /> Loading your application...
            </div>
          )}

          {!loading && error && (
            <div role="alert" className="flex items-start gap-3 p-4 rounded-brand bg-red-50 border border-red-200 text-red-800 text-sm">
              <XCircle className="w-5 h-5 flex-shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {data && (
            <>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-content-muted">Application reference</p>
                <p className="text-2xl font-heading font-bold text-navy tracking-wide">{data.reference}</p>
                <p className="text-sm text-content-body mt-1">{data.jobTitle}</p>
              </div>

              {paid && (
                <div className="p-5 rounded-brand bg-mint-pale border border-emerald-300 flex gap-3">
                  <CheckCircle2 className="w-6 h-6 text-[#088F5B] flex-shrink-0" />
                  <div>
                    <h1 className="text-xl font-heading font-bold text-navy">Application received</h1>
                    <p className="text-sm text-content-body mt-1">
                      Your {APPLICATION_FEE_LABEL} fee is confirmed and your application is now with our team. We have sent an SMS from WE 4 U.
                    </p>
                    <Link
                      to={`/careers/invoice?ref=${encodeURIComponent(data.reference)}&t=${encodeURIComponent(token)}`}
                      className="inline-block mt-3 text-sm font-semibold text-navy underline"
                    >
                      View / print your invoice
                    </Link>
                  </div>
                </div>
              )}

              {waitingPayHere && (
                <div className="p-5 rounded-brand bg-sky-50 border border-sky-200 flex gap-3">
                  <Loader2 className="w-6 h-6 text-sky-700 animate-spin flex-shrink-0" />
                  <div>
                    <h1 className="text-xl font-heading font-bold text-navy">Waiting for PayHere</h1>
                    <p className="text-sm text-content-body mt-1">
                      We are confirming your payment with PayHere. Keep this page open. Your application only counts once the payment is confirmed.
                    </p>
                    {polls >= 30 && (
                      <p className="text-sm text-amber-800 mt-2">
                        Still waiting. If you completed the payment, you will get an SMS shortly. If not, apply again or pay by bank transfer.
                      </p>
                    )}
                  </div>
                </div>
              )}

              {review && (
                <div className="p-5 rounded-brand bg-amber-50 border border-amber-200 flex gap-3">
                  <Clock className="w-6 h-6 text-amber-700 flex-shrink-0" />
                  <div>
                    <h1 className="text-xl font-heading font-bold text-navy">Receipt received</h1>
                    <p className="text-sm text-content-body mt-1">
                      Our team is verifying your bank payment. Your application is confirmed once verified, and we will SMS you from WE 4 U.
                    </p>
                  </div>
                </div>
              )}

              {failed && (
                <div className="p-5 rounded-brand bg-red-50 border border-red-200 flex gap-3">
                  <AlertTriangle className="w-6 h-6 text-red-700 flex-shrink-0" />
                  <div>
                    <h1 className="text-xl font-heading font-bold text-navy">Payment not completed</h1>
                    <p className="text-sm text-content-body mt-1">
                      Your application is not submitted because the {APPLICATION_FEE_LABEL} fee was not confirmed. You can pay by bank transfer below, or{' '}
                      <Link to="/careers" className="underline font-semibold text-navy">start a new application</Link>.
                    </p>
                  </div>
                </div>
              )}

              {(failed || needsReceipt || (waitingPayHere && polls >= 30)) && (
                <div className="space-y-3 border-t border-border-subtle pt-5">
                  <h2 className="font-heading font-bold text-navy">Pay by card (PayHere)</h2>
                  <p className="text-sm text-content-body">
                    Pay the {APPLICATION_FEE_LABEL} fee again with PayHere. Your CV and answers are already saved.
                  </p>
                  {payError && <p role="alert" className="text-sm text-red-600 font-medium">{payError}</p>}
                  <Button type="button" variant="primary" size="md" onClick={handlePayAgain} isLoading={paying} leftIcon={<CreditCard className="w-4 h-4" />}>
                    Pay {APPLICATION_FEE_LABEL} with PayHere
                  </Button>
                  <p className="text-xs text-content-muted">
                    Already paid by card? WhatsApp your payment proof to <strong>{SUPPORT_WHATSAPP}</strong> with reference {data.reference}.
                  </p>
                </div>
              )}

              {(needsReceipt || failed) && (
                <div className="space-y-4 border-t border-border-subtle pt-5">
                  <h2 className="font-heading font-bold text-navy">
                    {data.paymentStatus === 'rejected' ? 'Your receipt could not be verified. Upload it again' : 'Pay by bank transfer'}
                  </h2>
                  <div className="p-4 rounded-brand bg-neutral-soft border border-border-subtle text-sm">
                    <p className="font-semibold text-navy mb-1">Transfer {APPLICATION_FEE_LABEL} to:</p>
                    <p>{BANK_DETAILS.bank}</p>
                    <p>Account no. <strong>{BANK_DETAILS.accountNumber}</strong></p>
                    <p>Account name: <strong>{BANK_DETAILS.accountName}</strong></p>
                    <p>Branch: <strong>{BANK_DETAILS.branch}</strong></p>
                  </div>
                  <FormField label="Bank receipt" id="s-receipt" required hint="JPG, PNG, WEBP or PDF, up to 3 MB">
                    <input
                      id="s-receipt"
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      onChange={(e) => setReceipt(e.target.files?.[0] || null)}
                      className="block w-full text-sm file:mr-3 file:h-10 file:px-4 file:rounded-brand file:border-0 file:bg-navy file:text-white file:font-semibold"
                    />
                  </FormField>
                  <FormField label="Payer name" id="s-payer">
                    <Input id="s-payer" value={payerName} onChange={(e) => setPayerName(e.target.value)} maxLength={120} />
                  </FormField>
                  {uploadError && <p role="alert" className="text-sm text-red-600 font-medium">{uploadError}</p>}
                  <Button type="button" variant="primary" size="md" onClick={handleReceipt} isLoading={uploading} leftIcon={<FileUp className="w-4 h-4" />}>
                    Upload receipt
                  </Button>
                </div>
              )}
            </>
          )}

          {data && <ApplicationFeeNotice />}

          <div className="pt-2">
            <Button to="/careers" variant="outline" size="md">
              Back to careers
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};
