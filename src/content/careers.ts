export const APPLICATION_FEE = 1000;
// Applicants WhatsApp payment proof here if a card payment was not verified.
export const SUPPORT_WHATSAPP = '0770776666';

export const APPLICATION_FEE_LABEL = 'LKR 1,000';

export const APPLICATION_INTERVIEW_NOTE =
  'After you apply, WE 4 U will contact you and schedule an interview. The interview will take place, but it does not guarantee that WE 4 U will confirm you for the job.';

export const APPLICATION_FEE_PURPOSE =
  'The Rs. 1,000 application fee is introduced to avoid fake and unnecessary CV submissions and to ensure that only genuinely interested candidates apply.';

export const APPLICATION_FEE_REFUND =
  'If you are not selected for the job, the full application fee will be refunded.';

export const CAREERS_TAGLINE = 'WE 4 U – Your Future, Our Priority.';

export const BANK_DETAILS = {
  bank: 'Hatton National Bank (HNB)',
  accountNumber: '144020186518',
  accountName: 'We 4 U Pvt Ltd',
  branch: 'Thirunalvely',
};

export type QuestionType = 'text' | 'textarea' | 'select';

export interface JobQuestion {
  id: string;
  label: string;
  type: QuestionType;
  options?: string[];
  placeholder?: string;
  minLength?: number;
  optional?: boolean;
}

export type Department =
  | 'Technology & Data'
  | 'Sales & Partnerships'
  | 'Accounts & Finance'
  | 'Operations & Support'
  | 'Marketing & People'
  | 'Internships'
  | 'Other Roles';

export interface JobOpening {
  id: string;
  title: string;
  department: Department;
  type: 'Full-time' | 'Part-time' | 'Internship' | 'Contract';
  location: string;
  level: 'Intern' | 'Junior' | 'Mid' | 'Senior' | 'Lead';
  summary: string;
  responsibilities: string[];
  requirements: string[];
  questions: JobQuestion[];
}

export const DEPARTMENTS: Department[] = [
  'Technology & Data',
  'Sales & Partnerships',
  'Accounts & Finance',
  'Operations & Support',
  'Marketing & People',
  'Internships',
  'Other Roles',
];

export const EDUCATION_LEVELS = [
  'G.C.E. Ordinary Level',
  'G.C.E. Advanced Level',
  'Diploma / HND',
  "Bachelor's degree",
  "Master's degree or higher",
  'Professional qualification (CIMA / ACCA / AAT / CA etc.)',
];

export const EXPERIENCE_OPTIONS = ['No experience (fresher)', 'Under 1 year', '1-2 years', '3-5 years', '6-10 years', 'More than 10 years'];

export const WORK_ARRANGEMENTS = ['On-site (Jaffna / Northern Province)', 'On-site (Colombo)', 'Hybrid', 'Remote'];

export const GENERAL_QUESTIONS: JobQuestion[] = [
  {
    id: 'why-we4u',
    label: 'Why do you want to work at WE 4 U, and what do you hope to learn or achieve here?',
    type: 'textarea',
    minLength: 40,
    placeholder: 'Tell us in your own words (at least a few sentences).',
  },
  {
    id: 'pressure-story',
    label: 'Describe a time you helped someone or solved a difficult problem under pressure. What did you do and what was the result?',
    type: 'textarea',
    minLength: 40,
  },
  {
    id: 'work-arrangement',
    label: 'Which work arrangement suits you?',
    type: 'select',
    options: WORK_ARRANGEMENTS,
  },
  {
    id: 'sensitive-data',
    label: 'Our service handles private details about children, seniors and medical needs. Are you comfortable working under strict confidentiality rules?',
    type: 'select',
    options: ['Yes, I understand and agree', 'Yes, but I would like to know the rules first', 'No'],
  },
];

export const JOBS: JobOpening[] = [
  {
    id: 'software-engineer',
    title: 'Software Engineer (Full-Stack)',
    department: 'Technology & Data',
    type: 'Full-time',
    location: 'Jaffna / Colombo / Hybrid',
    level: 'Mid',
    summary:
      'Build and run the We 4 U web platform: public site, admin portal, PayHere payments and SMS flows used by families and partner shops across Sri Lanka.',
    responsibilities: [
      'Develop features in React, TypeScript and Supabase (Postgres).',
      'Maintain Vercel serverless APIs for payments and SMS.',
      'Review code, write tests and fix production issues quickly.',
      'Protect personal data with correct access rules and logging.',
    ],
    requirements: [
      '2+ years building production web apps (React / TypeScript).',
      'Comfortable with SQL, REST APIs and Git.',
      'Understanding of authentication, RLS or similar access control.',
      'Clear written English and Tamil or Sinhala communication.',
    ],
    questions: [
      { id: 'se-stack', label: 'Which languages and frameworks have you used in production? Give one project you are proud of.', type: 'textarea', minLength: 40 },
      { id: 'se-security', label: 'How would you stop one user from reading another user’s records in a web app?', type: 'textarea', minLength: 40 },
      { id: 'se-link', label: 'Link to GitHub, portfolio or a live project (if any).', type: 'text', placeholder: 'https://', optional: true },
    ],
  },
  {
    id: 'data-scientist',
    title: 'Data Scientist',
    department: 'Technology & Data',
    type: 'Full-time',
    location: 'Hybrid / Remote',
    level: 'Mid',
    summary:
      'Turn registration, incident and subscription data into insight: renewal prediction, fraud and duplicate detection, and operational forecasting for the safety office.',
    responsibilities: [
      'Build models and dashboards for renewals, churn and band demand.',
      'Detect anomalies in payments and registrations.',
      'Design privacy-safe datasets and experiments.',
      'Explain results clearly to non-technical teams.',
    ],
    requirements: [
      'Strong Python (pandas, scikit-learn) and SQL.',
      'Experience with data visualisation and statistics.',
      'Care with sensitive personal data and anonymisation.',
      'Degree in data science, statistics, CS or related field (or equivalent experience).',
    ],
    questions: [
      { id: 'ds-project', label: 'Describe a data project end-to-end: the question, the data, the method and the business result.', type: 'textarea', minLength: 50 },
      { id: 'ds-tools', label: 'Which tools do you use for modelling and reporting?', type: 'text', placeholder: 'e.g. Python, SQL, Power BI' },
      { id: 'ds-privacy', label: 'How would you analyse data about children and seniors while protecting their privacy?', type: 'textarea', minLength: 40 },
    ],
  },
  {
    id: 'data-analyst',
    title: 'Data / BI Analyst',
    department: 'Technology & Data',
    type: 'Full-time',
    location: 'Hybrid',
    level: 'Junior',
    summary: 'Own reporting for management: sales by shop, renewals, payments and office response times.',
    responsibilities: [
      'Build weekly and monthly reports from Supabase/Postgres.',
      'Reconcile payment, vendor and subscription numbers.',
      'Spot trends and flag issues early.',
      'Keep dashboards accurate and documented.',
    ],
    requirements: [
      'Good SQL and Excel / Google Sheets.',
      'Experience with a BI tool is a plus.',
      'Attention to detail with numbers.',
    ],
    questions: [
      { id: 'da-sql', label: 'Describe a report or dashboard you built and who used it.', type: 'textarea', minLength: 40 },
      { id: 'da-tools', label: 'Which BI / spreadsheet tools are you strongest in?', type: 'text' },
    ],
  },
  {
    id: 'devops-engineer',
    title: 'DevOps / Cloud Engineer',
    department: 'Technology & Data',
    type: 'Full-time',
    location: 'Hybrid / Remote',
    level: 'Mid',
    summary: 'Keep the platform fast, secure and always on: Vercel, Supabase, monitoring, backups and incident response.',
    responsibilities: [
      'Manage environments, secrets and CI/CD.',
      'Set up monitoring, alerts and backups.',
      'Harden infrastructure and review access.',
      'Support developers during releases.',
    ],
    requirements: [
      '2+ years in DevOps, SRE or cloud engineering.',
      'Experience with CI/CD, Linux and cloud platforms.',
      'Knowledge of web security basics.',
    ],
    questions: [
      { id: 'do-incident', label: 'Describe a production outage you handled. What was the cause and what did you change afterwards?', type: 'textarea', minLength: 50 },
      { id: 'do-secrets', label: 'How do you keep API keys and passwords out of source code?', type: 'textarea', minLength: 30 },
    ],
  },
  {
    id: 'qa-engineer',
    title: 'QA / Test Engineer',
    department: 'Technology & Data',
    type: 'Full-time',
    location: 'Hybrid',
    level: 'Junior',
    summary: 'Make sure every release works: registration, payments, SMS and admin tools.',
    responsibilities: [
      'Write test plans and run manual and automated tests.',
      'Report clear, reproducible bugs.',
      'Check payment and SMS flows before each release.',
    ],
    requirements: [
      'Experience testing web applications.',
      'Familiarity with browser dev tools; automation experience is a plus.',
      'Methodical, detail-focused mindset.',
    ],
    questions: [
      { id: 'qa-bug', label: 'Describe the most interesting bug you found and how you reported it.', type: 'textarea', minLength: 40 },
      { id: 'qa-auto', label: 'Which test tools or frameworks have you used?', type: 'text', optional: true },
    ],
  },
  {
    id: 'ui-ux-designer',
    title: 'UI/UX Designer',
    department: 'Technology & Data',
    type: 'Full-time',
    location: 'Hybrid / Remote',
    level: 'Mid',
    summary: 'Design simple, accessible journeys for parents, seniors, shop partners and office staff.',
    responsibilities: [
      'Design web and mobile flows in Figma.',
      'Keep a consistent brand and component library.',
      'Test designs with real users.',
    ],
    requirements: ['Portfolio of shipped product work.', 'Strong accessibility awareness.', 'Comfortable in English, Tamil or Sinhala.'],
    questions: [
      { id: 'ux-portfolio', label: 'Link to your portfolio.', type: 'text', placeholder: 'https://' },
      { id: 'ux-process', label: 'Explain how you would design a registration form for stressed parents using a phone.', type: 'textarea', minLength: 40 },
    ],
  },
  {
    id: 'it-support',
    title: 'IT Support & Network Officer',
    department: 'Technology & Data',
    type: 'Full-time',
    location: 'On-site (Jaffna / Colombo)',
    level: 'Junior',
    summary: 'Look after office computers, internet, phones and accounts so the support team never stops.',
    responsibilities: [
      'Set up and maintain laptops, printers and networks.',
      'Manage user accounts, email and device security.',
      'Troubleshoot staff issues quickly.',
      'Keep an asset and licence register.',
    ],
    requirements: ['Diploma or experience in IT support.', 'Windows and basic network knowledge.', 'Friendly, patient communication.'],
    questions: [
      { id: 'its-fix', label: 'Describe a tough IT problem you fixed and how you found the cause.', type: 'textarea', minLength: 40 },
      { id: 'its-cert', label: 'Certifications held (CCNA, CompTIA, etc.), if any.', type: 'text', optional: true },
    ],
  },
  {
    id: 'cybersecurity-analyst',
    title: 'Cybersecurity Analyst',
    department: 'Technology & Data',
    type: 'Full-time',
    location: 'Hybrid / Remote',
    level: 'Mid',
    summary: 'Protect the private data of families and wearers: reviews, testing, monitoring and policy.',
    responsibilities: [
      'Run security reviews and vulnerability scans.',
      'Monitor suspicious activity and respond to incidents.',
      'Advise on privacy law and secure development.',
    ],
    requirements: ['Experience in application or cloud security.', 'Knowledge of OWASP Top 10.', 'Clear reporting skills.'],
    questions: [
      { id: 'cs-risk', label: 'List the top three risks for a website that stores children’s details and how you would reduce each.', type: 'textarea', minLength: 50 },
      { id: 'cs-cert', label: 'Certifications or training (CEH, Security+, etc.), if any.', type: 'text', optional: true },
    ],
  },
  {
    id: 'sales-executive',
    title: 'Sales Executive (Shops & Retail)',
    department: 'Sales & Partnerships',
    type: 'Full-time',
    location: 'Northern Province / Island-wide',
    level: 'Junior',
    summary: 'Sign pharmacies, school suppliers and family shops to sell We 4 U bands and keep their stock healthy.',
    responsibilities: [
      'Visit and onboard partner shops.',
      'Train staff to register bands correctly.',
      'Meet monthly sales and renewal targets.',
      'Report competitor and market feedback.',
    ],
    requirements: ['1+ years in field or retail sales (or strong potential).', 'Fluent Tamil and/or Sinhala; good English.', 'Own transport preferred.'],
    questions: [
      { id: 'sales-target', label: 'Describe your best sales result and how you achieved it.', type: 'textarea', minLength: 40 },
      { id: 'sales-area', label: 'Which districts can you cover regularly?', type: 'text' },
      { id: 'sales-transport', label: 'Do you have a motorbike or vehicle licence?', type: 'select', options: ['Motorbike licence', 'Light vehicle licence', 'Both', 'Neither'] },
    ],
  },
  {
    id: 'partnership-manager',
    title: 'Partnerships & Vendor Manager',
    department: 'Sales & Partnerships',
    type: 'Full-time',
    location: 'Colombo / Jaffna',
    level: 'Senior',
    summary: 'Lead relationships with vendor shops, schools, NGOs and corporate partners, including commissions and payouts.',
    responsibilities: [
      'Grow and manage the vendor network.',
      'Negotiate agreements and commissions.',
      'Resolve partner issues with accounts and operations.',
      'Plan campaigns with schools and elder-care organisations.',
    ],
    requirements: ['4+ years in B2B sales or partnership roles.', 'Strong negotiation and reporting skills.', 'Experience managing a small team is a plus.'],
    questions: [
      { id: 'pm-deal', label: 'Describe a partnership you built from scratch and the results.', type: 'textarea', minLength: 50 },
      { id: 'pm-plan', label: 'How would you recruit 50 partner shops in your first six months?', type: 'textarea', minLength: 50 },
    ],
  },
  {
    id: 'inside-sales-agent',
    title: 'Inside Sales & Telemarketing Agent',
    department: 'Sales & Partnerships',
    type: 'Full-time',
    location: 'On-site (Jaffna / Colombo)',
    level: 'Junior',
    summary: 'Call leads, explain subscriptions and renewals, and help families register their bands.',
    responsibilities: ['Call new and expiring customers.', 'Explain plans clearly and honestly.', 'Record every call in the system.'],
    requirements: ['Clear, polite phone manner.', 'Tamil, Sinhala and English helpful.', 'Basic computer skills.'],
    questions: [
      { id: 'isa-call', label: 'How would you handle a worried parent who thinks the band is too expensive?', type: 'textarea', minLength: 40 },
      { id: 'isa-lang', label: 'Which languages can you work in?', type: 'text', placeholder: 'e.g. Tamil, English' },
    ],
  },
  {
    id: 'accountant',
    title: 'Accountant',
    department: 'Accounts & Finance',
    type: 'Full-time',
    location: 'Jaffna / Colombo',
    level: 'Mid',
    summary: 'Own the books of WE 4 U (PVT) LTD: bookkeeping, tax, vendor commissions and payment reconciliation.',
    responsibilities: [
      'Maintain accounts and monthly closing.',
      'Reconcile PayHere, bank and cash receipts.',
      'Prepare VAT, PAYE and tax filings.',
      'Process vendor commissions and payouts.',
    ],
    requirements: [
      'Finalist or qualified (AAT / CIMA / ACCA / CA) or relevant degree.',
      '2+ years in accounting; Sri Lankan tax knowledge.',
      'Experience with accounting software.',
    ],
    questions: [
      { id: 'ac-software', label: 'Which accounting software have you used and at what level?', type: 'text' },
      { id: 'ac-recon', label: 'Explain how you would reconcile online card payments against bank deposits each month.', type: 'textarea', minLength: 50 },
      { id: 'ac-qual', label: 'Your professional qualification status.', type: 'select', options: ['Qualified', 'Final level', 'Intermediate level', 'Degree holder', 'Other'] },
    ],
  },
  {
    id: 'accounts-assistant',
    title: 'Accounts Assistant / Payroll Clerk',
    department: 'Accounts & Finance',
    type: 'Full-time',
    location: 'On-site (Jaffna / Colombo)',
    level: 'Junior',
    summary: 'Support daily accounts: receipts, invoices, petty cash, payroll inputs and filing.',
    responsibilities: ['Record receipts and payments.', 'Prepare invoices and vendor statements.', 'Assist with payroll and EPF/ETF.', 'Keep documents organised.'],
    requirements: ['A/L or diploma in accounting.', 'Good Excel skills.', 'Honest and accurate.'],
    questions: [
      { id: 'aa-excel', label: 'Rate your Excel skills and mention functions you use often (e.g. VLOOKUP, pivot tables).', type: 'textarea', minLength: 30 },
      { id: 'aa-exp', label: 'Describe your accounts or clerical experience.', type: 'textarea', minLength: 30 },
    ],
  },
  {
    id: 'finance-manager',
    title: 'Finance Manager',
    department: 'Accounts & Finance',
    type: 'Full-time',
    location: 'Colombo / Jaffna',
    level: 'Lead',
    summary: 'Lead finance, budgeting, compliance and reporting to the board and the Norwegian head office.',
    responsibilities: ['Lead monthly and annual reporting.', 'Manage budgets, cash flow and audits.', 'Ensure tax and company-law compliance.', 'Lead the accounts team.'],
    requirements: ['Qualified accountant with 6+ years experience.', 'Experience with multinational reporting is a plus.', 'Strong leadership and English.'],
    questions: [
      { id: 'fm-lead', label: 'Describe a finance process you improved and the measurable impact.', type: 'textarea', minLength: 50 },
      { id: 'fm-group', label: 'Have you reported to an overseas parent company? How did you handle currency and reporting standards?', type: 'textarea', minLength: 40 },
    ],
  },
  {
    id: 'office-agent',
    title: 'Office Contact Agent (Safety Desk)',
    department: 'Operations & Support',
    type: 'Full-time',
    location: 'On-site (Jaffna / Colombo)',
    level: 'Junior',
    summary: 'Answer calls from people who found a band wearer, contact emergency contacts calmly and record every step.',
    responsibilities: ['Take found-band calls and verify codes.', 'Contact emergency contacts quickly.', 'Log every action in the admin portal.', 'Work shifts including weekends.'],
    requirements: ['Calm, caring and clear on the phone.', 'Tamil, Sinhala and English preferred.', 'Strict about confidentiality.'],
    questions: [
      { id: 'oa-scenario', label: 'A caller found a lost child wearing our band and is panicking. What do you say and do, step by step?', type: 'textarea', minLength: 50 },
      { id: 'oa-shifts', label: 'Can you work rotating shifts and weekends?', type: 'select', options: ['Yes', 'Weekdays only', 'Evenings only'] },
    ],
  },
  {
    id: 'operations-lead',
    title: 'Operations & Support Lead',
    department: 'Operations & Support',
    type: 'Full-time',
    location: 'Jaffna / Colombo',
    level: 'Lead',
    summary: 'Run the safety office: staffing, procedures, quality checks and escalations.',
    responsibilities: ['Create and update emergency procedures.', 'Lead and train the office team.', 'Review incidents and improve response time.', 'Report weekly to management.'],
    requirements: ['3+ years leading a support or call-centre team.', 'Strong process and people skills.', 'Excellent judgement under pressure.'],
    questions: [
      { id: 'ol-team', label: 'How do you train and measure a new support agent in the first 30 days?', type: 'textarea', minLength: 50 },
      { id: 'ol-escal', label: 'Describe a serious escalation you handled.', type: 'textarea', minLength: 40 },
    ],
  },
  {
    id: 'logistics-officer',
    title: 'Warehouse & Logistics Officer',
    department: 'Operations & Support',
    type: 'Full-time',
    location: 'On-site (Jaffna)',
    level: 'Junior',
    summary: 'Receive, count, label and dispatch bands to partner shops and keep inventory accurate.',
    responsibilities: ['Check and stock new batches.', 'Pack and dispatch orders.', 'Track band codes and returns.', 'Report shortages quickly.'],
    requirements: ['Organised and reliable.', 'Basic computer skills.', 'Able to lift and pack stock.'],
    questions: [
      { id: 'lo-inv', label: 'How would you make sure every band code is counted and none are lost?', type: 'textarea', minLength: 40 },
      { id: 'lo-exp', label: 'Previous warehouse or inventory experience (if any).', type: 'text', optional: true },
    ],
  },
  {
    id: 'customer-success',
    title: 'Customer Success Executive',
    department: 'Operations & Support',
    type: 'Full-time',
    location: 'Hybrid / On-site',
    level: 'Junior',
    summary: 'Help families register, renew and fix issues; keep subscriptions active and customers happy.',
    responsibilities: ['Answer registration and renewal enquiries.', 'Follow up expiring subscriptions.', 'Correct wrong phone numbers and details.', 'Collect feedback.'],
    requirements: ['Excellent communication.', 'Patient and organised.', 'Tamil / Sinhala and English.'],
    questions: [
      { id: 'cse-hard', label: 'Describe how you would handle an angry customer whose renewal payment failed.', type: 'textarea', minLength: 40 },
      { id: 'cse-lang', label: 'Languages you can work in.', type: 'text' },
    ],
  },
  {
    id: 'digital-marketing',
    title: 'Digital Marketing Executive',
    department: 'Marketing & People',
    type: 'Full-time',
    location: 'Hybrid / Remote',
    level: 'Mid',
    summary: 'Grow awareness and registrations through SEO, social media, schools and community partners.',
    responsibilities: ['Plan and run Facebook / Instagram / Google campaigns.', 'Improve SEO for we4u.care.', 'Create content in Tamil, Sinhala and English.', 'Report campaign results.'],
    requirements: ['Proven social media or performance marketing results.', 'Strong writing.', 'Analytics skills.'],
    questions: [
      { id: 'dm-camp', label: 'Describe a campaign you ran, the budget range, and the results.', type: 'textarea', minLength: 50 },
      { id: 'dm-link', label: 'Link to work samples or pages you manage.', type: 'text', placeholder: 'https://', optional: true },
    ],
  },
  {
    id: 'hr-executive',
    title: 'HR & Recruitment Executive',
    department: 'Marketing & People',
    type: 'Full-time',
    location: 'Jaffna / Colombo',
    level: 'Mid',
    summary: 'Hire and onboard the growing team, manage records, leave and employee relations.',
    responsibilities: ['Screen applications and arrange interviews.', 'Prepare contracts and onboarding.', 'Maintain staff records and policies.', 'Support training and performance reviews.'],
    requirements: ['Experience in HR or recruitment.', 'Knowledge of Sri Lankan labour law basics.', 'Discreet and fair.'],
    questions: [
      { id: 'hr-process', label: 'Describe your recruitment process from vacancy to offer.', type: 'textarea', minLength: 50 },
      { id: 'hr-law', label: 'Which Sri Lankan labour regulations do you work with regularly?', type: 'text' },
    ],
  },
  {
    id: 'intern-software',
    title: 'Software Engineering Intern',
    department: 'Internships',
    type: 'Internship',
    location: 'Hybrid / Remote',
    level: 'Intern',
    summary: 'Learn on a live product: fix bugs, build small features and ship code with mentoring.',
    responsibilities: ['Pair with senior engineers.', 'Fix bugs and write tests.', 'Build small UI and API features.', 'Present your work to the team.'],
    requirements: ['Currently studying IT / CS or recently graduated.', 'Basic JavaScript or Python.', 'Eager to learn.'],
    questions: [
      { id: 'is-uni', label: 'University / institute and current year of study.', type: 'text' },
      { id: 'is-proj', label: 'Describe a project or assignment you built and what you learned.', type: 'textarea', minLength: 40 },
      { id: 'is-duration', label: 'How many months can you commit?', type: 'select', options: ['3 months', '4-6 months', '6+ months'] },
    ],
  },
  {
    id: 'intern-data',
    title: 'Data Science Intern',
    department: 'Internships',
    type: 'Internship',
    location: 'Hybrid / Remote',
    level: 'Intern',
    summary: 'Work with our data scientist on cleaning, analysis and simple models.',
    responsibilities: ['Clean and explore datasets.', 'Build charts and reports.', 'Try simple prediction models.', 'Document findings.'],
    requirements: ['Studying data science, statistics or CS.', 'Python or R basics.', 'Curious and careful.'],
    questions: [
      { id: 'id-uni', label: 'University / institute and current year of study.', type: 'text' },
      { id: 'id-proj', label: 'Describe any data project or course work you completed.', type: 'textarea', minLength: 40 },
      { id: 'id-duration', label: 'How many months can you commit?', type: 'select', options: ['3 months', '4-6 months', '6+ months'] },
    ],
  },
  {
    id: 'intern-sales-marketing',
    title: 'Sales & Marketing Intern',
    department: 'Internships',
    type: 'Internship',
    location: 'Jaffna / Colombo / Hybrid',
    level: 'Intern',
    summary: 'Support campaigns, shop visits and social media while learning real sales and marketing skills.',
    responsibilities: ['Help with shop visits and lead lists.', 'Draft social posts and flyers.', 'Track leads in a spreadsheet.', 'Join campaign reviews.'],
    requirements: ['Studying business, marketing or related field.', 'Good communication.', 'Self-motivated.'],
    questions: [
      { id: 'ism-uni', label: 'University / institute and current year of study.', type: 'text' },
      { id: 'ism-idea', label: 'Give one idea to promote a child-safety band in your community.', type: 'textarea', minLength: 40 },
      { id: 'ism-duration', label: 'How many months can you commit?', type: 'select', options: ['3 months', '4-6 months', '6+ months'] },
    ],
  },
  {
    id: 'intern-accounts',
    title: 'Accounts & Finance Intern',
    department: 'Internships',
    type: 'Internship',
    location: 'On-site (Jaffna / Colombo)',
    level: 'Intern',
    summary: 'Learn bookkeeping, reconciliation and reporting alongside our accountant.',
    responsibilities: ['Enter receipts and payments.', 'Help with reconciliation.', 'Prepare simple reports.', 'Organise documents.'],
    requirements: ['Studying accounting / finance (AAT, CIMA, ACCA, degree).', 'Good Excel basics.', 'Accurate and honest.'],
    questions: [
      { id: 'iac-uni', label: 'University / institute and level you are studying.', type: 'text' },
      { id: 'iac-why', label: 'Why do you want an accounts internship in a startup?', type: 'textarea', minLength: 40 },
      { id: 'iac-duration', label: 'How many months can you commit?', type: 'select', options: ['3 months', '4-6 months', '6+ months'] },
    ],
  },
  {
    id: 'general-application',
    title: 'Other Role / Open Application',
    department: 'Other Roles',
    type: 'Full-time',
    location: 'Any',
    level: 'Mid',
    summary: 'Do not see your role? Tell us how you can help WE 4 U grow in Sri Lanka and we will keep your application on file.',
    responsibilities: ['Depends on your skills and our needs.'],
    requirements: ['A clear skill we do not yet have.', 'Strong motivation to join the mission.'],
    questions: [
      { id: 'ga-role', label: 'Which role or area do you want to work in?', type: 'text' },
      { id: 'ga-value', label: 'What can you do for WE 4 U that would make a real difference?', type: 'textarea', minLength: 50 },
    ],
  },
];

export function findJob(id: string | undefined): JobOpening | undefined {
  return JOBS.find((job) => job.id === id);
}
