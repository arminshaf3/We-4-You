import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Loader2, Printer, XCircle } from 'lucide-react';
import { Logo } from '../../components/common/Logo';
import {
  APPLICATION_FEE_LABEL,
  APPLICATION_FEE_PURPOSE,
  APPLICATION_FEE_REFUND,
  APPLICATION_INTERVIEW_NOTE,
  BANK_DETAILS,
  CAREERS_TAGLINE,
} from '../../content/careers';
import { ApplicationStatusResult, fetchApplicationStatus } from '../../services/careersService';

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('en-LK', { year: 'numeric', month: 'long', day: 'numeric' });
}

/**
 * Printable invoice for a paid job application. Reached from the SMS link
 * (we4u.care/i/<reference>/<token>) or from the application status page.
 */
export const CareerInvoicePage: React.FC = () => {
  const routeParams = useParams();
  const [query] = useSearchParams();
  const reference = routeParams.ref || query.get('ref') || '';
  const token = routeParams.token || query.get('t') || '';

  const [data, setData] = useState<ApplicationStatusResult | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.title = 'Invoice | WE 4 U';
    const robots = document.createElement('meta');
    robots.name = 'robots';
    robots.content = 'noindex, nofollow';
    document.head.appendChild(robots);
    if (!reference || !token) {
      setLoading(false);
      setError('This invoice link is incomplete.');
      return;
    }
    fetchApplicationStatus(reference, token)
      .then((result) => {
        setData(result);
        if (!result.invoice) setError('An invoice is created after your application fee has been confirmed as paid.');
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load the invoice.'))
      .finally(() => setLoading(false));
    return () => robots.remove();
  }, [reference, token]);

  const invoice = data?.invoice || null;
  const viaPayHere = invoice?.paymentMethod === 'payhere';

  return (
    <div className="min-h-screen bg-neutral-soft py-8 px-4 print:bg-white print:p-0">
      <div className="max-w-2xl mx-auto">
        {loading && (
          <div className="flex items-center gap-3 text-content-body justify-center py-20">
            <Loader2 className="w-5 h-5 animate-spin" /> Loading invoice...
          </div>
        )}

        {!loading && error && (
          <div role="alert" className="bg-white rounded-brand-lg border border-red-200 p-6 flex gap-3 text-sm text-red-800">
            <XCircle className="w-5 h-5 flex-shrink-0" />
            <div>
              <p>{error}</p>
              {data && (
                <Link
                  className="underline font-semibold mt-2 inline-block"
                  to={`/careers/status?ref=${encodeURIComponent(reference)}&t=${encodeURIComponent(token)}`}
                >
                  Check application status
                </Link>
              )}
            </div>
          </div>
        )}

        {data && invoice && (
          <>
            <div className="flex justify-end mb-3 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-brand bg-navy text-white text-sm font-semibold"
              >
                <Printer className="w-4 h-4" /> Print / save as PDF
              </button>
            </div>

            <article className="bg-white rounded-brand-lg border border-border-subtle shadow-card p-6 sm:p-10 print:shadow-none print:border-0">
              <header className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-border-subtle">
                <div>
                  <Logo variant="dark" />
                  <p className="text-xs text-content-muted mt-2">We 4 U (Pvt) Ltd - we4u.care</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold uppercase tracking-wider text-content-muted">Invoice / receipt</p>
                  <p className="text-xl font-heading font-bold text-navy">{invoice.number}</p>
                  <p className="text-sm text-content-body">Date: {formatDate(invoice.issuedAt)}</p>
                  <p className="inline-block mt-2 px-3 py-1 rounded-full bg-mint-pale text-[#088F5B] text-xs font-bold tracking-wide">PAID</p>
                </div>
              </header>

              <section className="grid sm:grid-cols-2 gap-6 py-6 text-sm">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-content-muted mb-1">Billed to</p>
                  <p className="font-semibold text-navy">{invoice.applicantName}</p>
                  <p>{invoice.email}</p>
                  <p>{invoice.phone}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-content-muted mb-1">Payment</p>
                  <p>
                    <span className="text-content-muted">Method: </span>
                    <strong className="text-navy">
                      {viaPayHere ? `PayHere${invoice.cardMethod ? ` (${invoice.cardMethod})` : ''}` : `Bank transfer (${BANK_DETAILS.bank})`}
                    </strong>
                  </p>
                  {invoice.paymentRef && (
                    <p>
                      <span className="text-content-muted">{viaPayHere ? 'PayHere payment ID: ' : 'Bank reference: '}</span>
                      <strong className="text-navy">{invoice.paymentRef}</strong>
                    </p>
                  )}
                  <p>
                    <span className="text-content-muted">Application ref: </span>
                    <strong className="text-navy">{data.reference}</strong>
                  </p>
                </div>
              </section>

              <table className="w-full text-sm border-t border-border-subtle">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wider text-content-muted">
                    <th className="py-3 font-semibold">Description</th>
                    <th className="py-3 font-semibold text-right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-border-subtle">
                    <td className="py-4">
                      <p className="font-semibold text-navy">Job application fee</p>
                      <p className="text-content-body">
                        {data.jobTitle}
                        {invoice.department ? ` - ${invoice.department}` : ''}
                      </p>
                    </td>
                    <td className="py-4 text-right font-semibold text-navy whitespace-nowrap">
                      {data.currency} {data.amount.toFixed(2)}
                    </td>
                  </tr>
                  <tr className="border-t-2 border-navy">
                    <td className="py-4 font-heading font-bold text-navy">Total paid</td>
                    <td className="py-4 text-right font-heading font-bold text-navy whitespace-nowrap">
                      {data.currency} {data.amount.toFixed(2)}
                    </td>
                  </tr>
                </tbody>
              </table>

              <p className="text-xs text-content-muted mt-6">
                The {APPLICATION_FEE_LABEL} application fee confirms your application with WE 4 U. This document is a computer-generated receipt and needs no signature.
              </p>
              <p className="text-xs text-content-muted mt-2">
                {APPLICATION_FEE_PURPOSE}
              </p>
              <p className="text-xs text-content-muted mt-2 font-semibold">
                {APPLICATION_FEE_REFUND}
              </p>
              <p className="text-xs text-content-muted mt-2">
                {APPLICATION_INTERVIEW_NOTE}
              </p>
              <p className="text-xs font-heading font-bold text-navy mt-2">{CAREERS_TAGLINE}</p>
            </article>

            <p className="text-center mt-4 text-sm print:hidden">
              <Link
                className="underline text-navy font-semibold"
                to={`/careers/status?ref=${encodeURIComponent(reference)}&t=${encodeURIComponent(token)}`}
              >
                Back to application status
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
};
