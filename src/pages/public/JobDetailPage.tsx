import React from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Button } from '../../components/common/Button';
import { APPLICATION_FEE_LABEL, JOBS, findJob } from '../../content/careers';
import { jobPath } from '../../content/careersSeo';
import { ApplicationFeeNotice } from '../../components/public/ApplicationFeeNotice';
import { Clock, Info, MapPin } from 'lucide-react';

/**
 * Indexable page for a single opening (/careers/jobs/:jobId). It has its own title, description,
 * canonical URL and structured data (see content/careersSeo.ts and components/public/Seo.tsx).
 */
export const JobDetailPage: React.FC = () => {
  const { jobId } = useParams();
  const job = findJob(jobId);
  if (!job) return <Navigate to="/careers" replace />;

  const related = JOBS.filter((item) => item.department === job.department && item.id !== job.id).slice(0, 4);
  const noun = job.type === 'Internship' ? 'internship' : 'job';

  return (
    <div className="py-10 sm:py-16 bg-white">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'Careers', to: '/careers' }, { label: job.title }]} className="mb-8" />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
          <article className="lg:col-span-2 space-y-8">
            <header>
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-mint-darker bg-mint-pale px-2.5 py-0.5 rounded-full border border-emerald-300/40">
                  {job.department}
                </span>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full">
                  {job.type}
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-heading font-bold text-navy leading-tight tracking-tight">
                {job.title} {job.id === 'general-application' ? '' : `– ${noun} in Sri Lanka`}
              </h1>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-content-muted mt-3">
                <span className="inline-flex items-center gap-1.5"><MapPin className="w-4 h-4" />{job.location}</span>
                <span className="inline-flex items-center gap-1.5"><Clock className="w-4 h-4" />{job.level} level</span>
              </div>
              <p className="text-lg text-content-body mt-4 leading-relaxed">{job.summary}</p>
            </header>

            <section aria-labelledby="about-we4u">
              <h2 id="about-we4u" className="text-xl font-heading font-bold text-navy mb-2">About WE 4 U (PVT) LTD</h2>
              <p className="text-content-body leading-relaxed">
                WE 4 U (PVT) LTD runs the We 4 You identification band and a private office contact service for children, adults, seniors and
                travelers across Sri Lanka. Our team works from Jaffna and Colombo to keep families connected when it matters.
              </p>
            </section>

            <section aria-labelledby="responsibilities">
              <h2 id="responsibilities" className="text-xl font-heading font-bold text-navy mb-3">What you will do</h2>
              <ul className="list-disc pl-5 space-y-2 text-content-body">
                {job.responsibilities.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="requirements">
              <h2 id="requirements" className="text-xl font-heading font-bold text-navy mb-3">What we look for</h2>
              <ul className="list-disc pl-5 space-y-2 text-content-body">
                {job.requirements.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="how-to-apply" className="p-6 rounded-brand-lg bg-neutral-soft border border-border-subtle">
              <h2 id="how-to-apply" className="text-xl font-heading font-bold text-navy mb-2">How to apply</h2>
              <ol className="list-decimal pl-5 space-y-1.5 text-content-body text-sm">
                <li>Fill in your details and answer a few general and role-specific questions.</li>
                <li>Upload your CV (PDF, DOC or DOCX, up to 3 MB).</li>
                <li>Pay the {APPLICATION_FEE_LABEL} application fee with PayHere or bank transfer (upload the receipt).</li>
                <li>You get an SMS from WE 4 U with your invoice, and we call you to inform the date.</li>
              </ol>
              <div className="flex items-start gap-2 mt-4 p-3 rounded-brand bg-amber-50 border border-amber-200 text-amber-950 text-sm">
                <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <p>
                  There is a one-time application fee of <strong>{APPLICATION_FEE_LABEL}</strong> per application. Your application is submitted
                  only after payment is confirmed.
                </p>
              </div>
              <ApplicationFeeNotice className="mt-4" />
              <div className="mt-5">
                <Button to={`/careers/apply/${job.id}`} variant="primary" size="lg">
                  Apply for this {noun}
                </Button>
              </div>
            </section>
          </article>

          <aside className="space-y-6" aria-label="More careers">
            {related.length > 0 && (
              <section>
                <h2 className="text-lg font-heading font-bold text-navy mb-3">More in {job.department}</h2>
                <ul className="space-y-2">
                  {related.map((item) => (
                    <li key={item.id}>
                      <Link to={jobPath(item)} className="block p-3 rounded-brand border border-border-subtle hover:border-navy transition-colors">
                        <span className="font-semibold text-navy text-sm block">{item.title}</span>
                        <span className="text-xs text-content-muted">{item.type} - {item.location}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <Link to="/careers" className="inline-block text-sm font-semibold text-navy underline">
              See all open positions
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
};
