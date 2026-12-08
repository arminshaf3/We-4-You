import React from 'react';
import { Link } from 'react-router-dom';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { guideSections } from '../../content/we4uGuide';

export const We4uGuidePage: React.FC = () => {
  return (
    <div className="py-10 sm:py-16 bg-white">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: 'We4U Guide' }]} className="mb-8" />
        <span className="inline-block text-xs font-semibold uppercase tracking-wider text-mint-darker bg-mint-pale px-3 py-1 rounded-full mb-3 border border-emerald-300/40">
          WE 4 U (PVT) LTD
        </span>
        <h1 className="text-4xl sm:text-5xl font-heading font-bold text-navy leading-tight tracking-tight">
          We4U, WE 4 U (PVT) LTD, and the We 4 You identification band
        </h1>
        <p className="text-lg text-content-body mt-4 leading-relaxed">
          This guide is for anyone searching We4U, We 4 U, we4u.care, WE 4 U (PVT) LTD, or an identification band in Sri Lanka. It explains who the company is, who can wear the band, and how the office contact service works.
        </p>
        <nav className="mt-8 p-5 rounded-brand bg-neutral-soft border border-border-subtle" aria-label="Guide sections">
          <p className="text-sm font-heading font-bold text-navy mb-3">On this page</p>
          <ul className="grid sm:grid-cols-2 gap-2 text-sm">
            {guideSections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="text-navy hover:underline">
                  {section.heading}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-10 space-y-10">
          {guideSections.map((section) => (
            <section key={section.id} id={section.id} className="scroll-mt-24">
              <h2 className="text-2xl sm:text-3xl font-heading font-bold text-navy">{section.heading}</h2>
              <div className="mt-4 space-y-4 text-base text-content-body leading-relaxed">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph.slice(0, 48)}>{paragraph}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
        <div className="mt-12 flex flex-col sm:flex-row gap-3">
          <Link to="/register" className="inline-flex justify-center px-5 py-3 rounded-brand bg-navy text-white font-semibold">
            Register a band
          </Link>
          <Link to="/subscriptions" className="inline-flex justify-center px-5 py-3 rounded-brand border border-navy text-navy font-semibold">
            View subscription prices
          </Link>
          <Link to="/contact" className="inline-flex justify-center px-5 py-3 rounded-brand border border-border-subtle text-navy font-semibold">
            Contact WE 4 U (PVT) LTD
          </Link>
        </div>
      </div>
    </div>
  );
};
