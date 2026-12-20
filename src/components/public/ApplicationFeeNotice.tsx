import React from 'react';
import { APPLICATION_INTERVIEW_NOTE, APPLICATION_FEE_PURPOSE, APPLICATION_FEE_REFUND, CAREERS_TAGLINE } from '../../content/careers';

export const ApplicationFeeNotice: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`p-4 sm:p-5 rounded-brand bg-amber-50 border border-amber-200 text-amber-950 text-sm space-y-2 ${className}`}>
    <p className="leading-relaxed">{APPLICATION_INTERVIEW_NOTE}</p>
    <p className="leading-relaxed">{APPLICATION_FEE_PURPOSE}</p>
    <p className="leading-relaxed font-semibold">{APPLICATION_FEE_REFUND}</p>
    <p className="font-heading font-bold text-navy pt-1">{CAREERS_TAGLINE}</p>
  </div>
);
