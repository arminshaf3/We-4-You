import {
  APPLICATION_FEE_LABEL,
  APPLICATION_FEE_PURPOSE,
  APPLICATION_FEE_REFUND,
  APPLICATION_INTERVIEW_NOTE,
  BANK_DETAILS,
  JOBS,
  JobOpening,
  findJob,
} from './careers';

/**
 * Single source of truth for careers SEO. It is used by the React <Seo /> component (client side
 * navigation) AND by scripts/seo-build.mjs (build time pre-rendering and sitemap), so crawlers that
 * do not run JavaScript still see a unique title, description, canonical URL and structured data
 * for every job page.
 */

export { JOBS };

export const SITE_URL = 'https://www.we4u.care';
export const BRAND = 'WE 4 U';
export const OG_IMAGE = `${SITE_URL}/hero-family.jpg`;

export interface SeoMeta {
  path: string;
  title: string; // full <title>, already contains the brand
  description: string;
  index: boolean;
  jsonLd: Record<string, unknown>[];
}

export const CAREERS_FAQ: { question: string; answer: string }[] = [
  {
    question: 'Who can apply for a job at WE 4 U?',
    answer:
      'Anyone living in Sri Lanka can apply for any open role, including fresh graduates and students applying for internships. If you do not see your role, use the Other Role / Open Application form.',
  },
  {
    question: 'Is there an application fee?',
    answer: `Yes. Every application has a one-time fee of ${APPLICATION_FEE_LABEL}, paid online with PayHere or by bank transfer. Your application is submitted only after the payment is confirmed. ${APPLICATION_FEE_PURPOSE} ${APPLICATION_FEE_REFUND}`,
  },
  {
    question: 'Will I get an interview?',
    answer: APPLICATION_INTERVIEW_NOTE,
  },
  {
    question: 'How do I pay by bank transfer?',
    answer: `Transfer ${APPLICATION_FEE_LABEL} to ${BANK_DETAILS.bank}, account ${BANK_DETAILS.accountNumber}, account name ${BANK_DETAILS.accountName}, branch ${BANK_DETAILS.branch}, then upload the bank receipt in the application form. Our team verifies the receipt and confirms your application by SMS.`,
  },
  {
    question: 'How will I know my application was received?',
    answer:
      'After your payment is confirmed you receive an SMS from WE 4 U with the position you applied for and a link to your invoice. We then call you to inform you of the next date.',
  },
  {
    question: 'Can I apply for more than one role?',
    answer: 'Yes. Each application is separate and has its own application fee.',
  },
  {
    question: 'What do I need to apply?',
    answer:
      'Your contact details, answers to a few general questions and role-specific questions, and your CV as a PDF, DOC or DOCX file up to 3 MB.',
  },
  {
    question: 'Where are the jobs based?',
    answer:
      'Most roles are in Jaffna (Northern Province) or Colombo, and several roles are hybrid or remote. The location is shown on every job page.',
  },
  {
    question: 'Does WE 4 U offer internships?',
    answer: 'Yes. We offer internships in software, data, sales and marketing, and accounts.',
  },
];

export function jobPath(job: JobOpening): string {
  return `/careers/jobs/${job.id}`;
}

function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,.;:\s]+$/, '')}…`;
}

export function jobSeo(job: JobOpening): SeoMeta {
  const noun = job.type === 'Internship' ? 'Internship' : 'Job';
  const title =
    job.id === 'general-application'
      ? `Open Application – Work With Us | ${BRAND}`
      : `${job.title} ${noun} in Sri Lanka | ${BRAND}`;
  const description = clip(
    `${job.title} – ${job.type}, ${job.location}. ${job.summary}`,
    158,
  );
  return {
    path: jobPath(job),
    title,
    description,
    index: true,
    jsonLd: [
      breadcrumbLd([
        { name: 'Home', path: '/' },
        { name: 'Careers', path: '/careers' },
        { name: job.title, path: jobPath(job) },
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': `${SITE_URL}${jobPath(job)}#webpage`,
        url: `${SITE_URL}${jobPath(job)}`,
        name: title,
        description,
        inLanguage: 'en-LK',
        isPartOf: { '@type': 'WebSite', name: BRAND, url: SITE_URL },
        about: { '@type': 'Organization', name: 'WE 4 U (PVT) LTD', url: SITE_URL },
      },
    ],
  };
}

export function careersSeo(): SeoMeta {
  return {
    path: '/careers',
    title: `Careers & Jobs in Sri Lanka – Software, Data, Sales, Accounts | ${BRAND}`,
    description:
      'Jobs and internships at WE 4 U (PVT) LTD in Jaffna and Colombo: software engineer, data scientist, IT, sales, accounts and operations roles. Apply online.',
    index: true,
    jsonLd: [
      breadcrumbLd([
        { name: 'Home', path: '/' },
        { name: 'Careers', path: '/careers' },
      ]),
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Open positions at WE 4 U',
        itemListElement: JOBS.map((job, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          url: `${SITE_URL}${jobPath(job)}`,
          name: job.title,
        })),
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: CAREERS_FAQ.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      },
    ],
  };
}

function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path === '/' ? '/' : item.path}`,
    })),
  };
}

/** Returns SEO data for any careers URL, or null if the path is not a careers page. */
export function careersSeoFor(pathname: string): SeoMeta | null {
  if (pathname === '/careers') return careersSeo();
  if (pathname.startsWith('/careers/jobs/')) {
    const job = findJob(pathname.replace('/careers/jobs/', '').replace(/\/$/, ''));
    return job ? jobSeo(job) : null;
  }
  return null;
}
