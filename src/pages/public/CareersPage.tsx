import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Button } from '../../components/common/Button';
import {
  APPLICATION_FEE_LABEL,
  BANK_DETAILS,
  DEPARTMENTS,
  JOBS,
  JobOpening,
} from '../../content/careers';
import { CAREERS_FAQ, jobPath } from '../../content/careersSeo';
import {
  Briefcase,
  MapPin,
  Clock,
  ChevronDown,
  ChevronUp,
  Globe2,
  FileText,
  CreditCard,
  MessageSquareText,
  ListChecks,
  Info,
  Search,
} from 'lucide-react';

const STEPS = [
  { icon: <ListChecks className="w-5 h-5" />, title: 'Choose a role', text: 'Pick the opening that fits your skills.' },
  { icon: <FileText className="w-5 h-5" />, title: 'Answer & upload CV', text: 'Tell us about yourself, answer role questions and attach your CV.' },
  { icon: <CreditCard className="w-5 h-5" />, title: `Pay ${APPLICATION_FEE_LABEL}`, text: 'Pay online with PayHere or bank transfer (upload your receipt).' },
  { icon: <MessageSquareText className="w-5 h-5" />, title: 'Get your SMS', text: 'Your application counts only after payment is confirmed. We then SMS you.' },
];

const JobCard: React.FC<{ job: JobOpening; open: boolean; onToggle: () => void }> = ({ job, open, onToggle }) => (
  <article className="bg-white rounded-brand-lg border border-border-subtle shadow-xs hover:shadow-card transition-shadow">
    <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
      <div className="space-y-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-mint-darker bg-mint-pale px-2.5 py-0.5 rounded-full border border-emerald-300/40">
            {job.department}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-700 bg-slate-100 px-2.5 py-0.5 rounded-full">
            {job.type}
          </span>
        </div>
        <h3 className="text-xl font-heading font-bold text-navy">
          <Link to={jobPath(job)} className="hover:underline">{job.title}</Link>
        </h3>
        <p className="text-sm text-content-body leading-relaxed">{job.summary}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-content-muted pt-1">
          <span className="inline-flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />{job.location}</span>
          <span className="inline-flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{job.level} level</span>
        </div>
      </div>
      <div className="flex sm:flex-col gap-2 flex-shrink-0">
        <Button to={`/careers/apply/${job.id}`} variant="primary" size="md">
          Apply Now
        </Button>
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="inline-flex items-center justify-center gap-1.5 h-12 px-4 text-sm font-semibold text-navy hover:bg-neutral-soft rounded-brand border border-border-subtle"
        >
          {open ? 'Hide details' : 'View details'}
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
      </div>
    </div>

    {open && (
      <div className="px-5 sm:px-6 pb-6 pt-1 grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-border-subtle">
        <div className="pt-5">
          <h4 className="text-sm font-heading font-bold text-navy mb-2">What you will do</h4>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-content-body">
            {job.responsibilities.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="pt-5">
          <h4 className="text-sm font-heading font-bold text-navy mb-2">What we look for</h4>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-content-body">
            {job.requirements.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </div>
    )}
  </article>
);

export const CareersPage: React.FC = () => {
  const [department, setDepartment] = useState<string>('All');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return JOBS.filter((job) => {
      const deptOk = department === 'All' || job.department === department;
      const textOk = !q || `${job.title} ${job.summary} ${job.department}`.toLowerCase().includes(q);
      return deptOk && textOk;
    });
  }, [department, query]);

  return (
    <div className="py-10 sm:py-16 bg-white">
      <div className="max-w-container mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'Careers' }]} className="mb-8" />

        <div className="max-w-3xl mb-10">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-mint-darker bg-mint-pale px-3 py-1 rounded-full mb-3 border border-emerald-300/40">
            Careers at WE 4 U
          </span>
          <h1 className="text-4xl sm:text-5xl font-heading font-bold text-navy leading-tight tracking-tight">
            Help us build a safer Sri Lanka.
          </h1>
          <p className="text-xl text-content-body mt-4 leading-relaxed">
            Join the team bringing identification-band safety and a caring contact office to families across the island.
          </p>
        </div>

        <section className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-12">
          <div className="lg:col-span-3 p-6 sm:p-8 rounded-brand-lg bg-navy text-white border border-navy-light">
            <div className="flex items-center gap-3 mb-3">
              <Globe2 className="w-6 h-6 text-mint" />
              <h2 className="text-xl sm:text-2xl font-heading font-bold text-white">A Norwegian company, now in Sri Lanka</h2>
            </div>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
              WE 4 U is a Norwegian company that is now implementing its identification-band and safety-contact service in Sri Lanka
              through WE 4 U (PVT) LTD. We are building the local team that will run the technology, partner shops, accounts and the
              24/7-style office service for families here.
            </p>
            <p className="text-sm sm:text-base text-slate-200 leading-relaxed mt-3">
              You will work with international standards for privacy and quality, and you will help shape how the service grows in the
              Northern Province, Colombo and across the country.
            </p>
          </div>

          <div className="lg:col-span-2 p-6 rounded-brand-lg bg-amber-50 border border-amber-200 text-amber-950">
            <div className="flex items-center gap-2 mb-2">
              <Info className="w-5 h-5" />
              <h2 className="text-lg font-heading font-bold">Application fee: {APPLICATION_FEE_LABEL}</h2>
            </div>
            <ul className="text-sm space-y-1.5 list-disc pl-5">
              <li>One fee per application, paid by PayHere or bank transfer.</li>
              <li>Your application is only submitted after payment is confirmed.</li>
              <li>After you apply, WE 4 U will contact you and schedule an interview. The interview does not guarantee that WE 4 U will confirm you for the job.</li>
              <li>The Rs. 1,000 application fee is introduced to avoid fake and unnecessary CV submissions and to ensure that only genuinely interested candidates apply.</li>
              <li>If you are not selected for the job, the full application fee will be refunded.</li>
              <li>We always SMS you from <strong>WE 4 U</strong>.</li>
            </ul>
            <p className="font-heading font-bold text-navy mt-3">WE 4 U – Your Future, Our Priority.</p>
          </div>
        </section>

        <section className="mb-12">
          <h2 className="text-2xl font-heading font-bold text-navy mb-5">How applying works</h2>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {STEPS.map((step, idx) => (
              <li key={step.title} className="p-5 rounded-brand-lg border border-border-subtle bg-neutral-soft">
                <div className="flex items-center gap-3 mb-2">
                  <span className="w-9 h-9 rounded-full bg-navy text-mint flex items-center justify-center">{step.icon}</span>
                  <span className="text-xs font-bold text-content-muted">Step {idx + 1}</span>
                </div>
                <h3 className="font-heading font-bold text-navy">{step.title}</h3>
                <p className="text-sm text-content-body mt-1">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
            <h2 className="text-2xl font-heading font-bold text-navy flex items-center gap-2">
              <Briefcase className="w-6 h-6 text-[#088F5B]" />
              Open positions <span className="text-base font-semibold text-content-muted">({filtered.length})</span>
            </h2>
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search roles"
                aria-label="Search roles"
                className="w-full h-11 pl-9 pr-3 text-sm rounded-brand border border-border-subtle focus:outline-none focus:ring-2 focus:ring-mint/40 focus:border-navy"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2 mb-6" role="tablist" aria-label="Departments">
            {['All', ...DEPARTMENTS].map((dept) => (
              <button
                key={dept}
                type="button"
                role="tab"
                aria-selected={department === dept}
                onClick={() => setDepartment(dept)}
                className={`px-3.5 py-2 text-sm font-semibold rounded-full border transition-colors ${
                  department === dept
                    ? 'bg-navy text-white border-navy'
                    : 'bg-white text-navy border-border-subtle hover:border-navy'
                }`}
              >
                {dept}
              </button>
            ))}
          </div>

          <div className="space-y-4">
            {filtered.map((job) => (
              <JobCard
                key={job.id}
                job={job}
                open={openId === job.id}
                onToggle={() => setOpenId(openId === job.id ? null : job.id)}
              />
            ))}
            {filtered.length === 0 && (
              <div className="p-10 text-center rounded-brand-lg border border-border-subtle bg-neutral-soft">
                <p className="font-heading font-bold text-navy">No roles match your search.</p>
                <p className="text-sm text-content-body mt-1">
                  Try another department or apply to{' '}
                  <Link to="/careers/apply/general-application" className="font-semibold underline text-navy">
                    Other Role / Open Application
                  </Link>
                  .
                </p>
              </div>
            )}
          </div>
        </section>

        <section className="mt-12" aria-labelledby="careers-faq">
          <h2 id="careers-faq" className="text-2xl font-heading font-bold text-navy mb-5">Careers FAQ</h2>
          <div className="space-y-3">
            {CAREERS_FAQ.map((item) => (
              <details key={item.question} className="group p-4 rounded-brand border border-border-subtle bg-white">
                <summary className="cursor-pointer font-heading font-bold text-navy text-sm sm:text-base">{item.question}</summary>
                <p className="text-sm text-content-body mt-2 leading-relaxed">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-12 p-6 rounded-brand-lg bg-neutral-soft border border-border-subtle text-sm text-content-body">
          <h2 className="font-heading font-bold text-navy mb-1">Paying by bank transfer?</h2>
          <p>
            Transfer {APPLICATION_FEE_LABEL} to <strong>{BANK_DETAILS.bank}</strong>, account <strong>{BANK_DETAILS.accountNumber}</strong>,
            account name <strong>{BANK_DETAILS.accountName}</strong>, branch <strong>{BANK_DETAILS.branch}</strong>, then upload the bank receipt
            on the last step of your application. Your application is confirmed after our team verifies the receipt.
          </p>
        </section>
      </div>
    </div>
  );
};
