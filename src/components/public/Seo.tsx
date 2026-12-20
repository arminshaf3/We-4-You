import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { OG_IMAGE, careersSeoFor } from '../../content/careersSeo';

const SITE = 'https://www.we4u.care';
const SITE_NAME = 'We 4 You';

const PAGES: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'Identification Bands for Every Age in Sri Lanka',
    description: 'We 4 You wristbands can be worn by children, adults, seniors, and travelers across every region of Sri Lanka. A private office reconnects someone with their emergency contacts.',
  },
  '/about': {
    title: 'About We 4 You',
    description: 'WE 4 U (PVT) LTD provides identification wristbands and a central office contact service for families in all provinces of Sri Lanka.',
  },
  '/how-it-works': {
    title: 'How the Identification Band Works',
    description: 'Register a band, wear it anywhere in Sri Lanka, and our office contacts your people if someone reports the code.',
  },
  '/subscriptions': {
    title: 'Band Subscription Plans',
    description: 'Choose a We 4 You subscription and pay online with PayHere. Coverage is for anyone wearing the band, in every region.',
  },
  '/register': {
    title: 'Register Your Band',
    description: 'Register a We 4 You identification band for a child, adult, senior, or traveler. Pay the subscription with PayHere.',
  },
  '/registration/confirmation': {
    title: 'Registration Received',
    description: 'Your We 4 You band registration has been received.',
  },
  '/contact': {
    title: 'Contact We 4 You',
    description: 'Contact the We 4 You office about a band, registration, or subscription. We reply by phone and SMS.',
  },
  '/found-band': {
    title: 'Found a We 4 You Band',
    description: 'Found someone wearing a We 4 You band anywhere in Sri Lanka? Report the code and our office contacts the registered person.',
  },
  '/we4u': {
    title: 'We4U | WE 4 U (PVT) LTD Identification Band',
    description: 'We4U and WE 4 U (PVT) LTD provide the We 4 You identification band on we4u.care for children, adults, and seniors in every province of Sri Lanka.',
  },
  '/careers': {
    title: 'Careers at WE 4 U',
    description: 'Jobs and internships at WE 4 U (PVT) LTD in Sri Lanka: software engineering, data science, IT, sales, accounts and operations roles. Apply online.',
  },
  '/faq': {
    title: 'Frequently Asked Questions',
    description: 'Answers about We 4 You bands, who can wear them, subscriptions, and how the office contact service works.',
  },
  '/privacy-policy': {
    title: 'Privacy Policy',
    description: 'How WE 4 U (PVT) LTD collects and protects personal data for band wearers and their contacts.',
  },
  '/terms': {
    title: 'Terms and Conditions',
    description: 'Terms for buying a We 4 You identification band and subscribing to the contact service at we4u.care.',
  },
  '/return-policy': {
    title: 'Return Policy',
    description: 'Return and refund rules for We 4 You identification bands.',
  },
};

function pageFor(pathname: string) {
  if (pathname.startsWith('/band/')) return PAGES['/found-band'];
  if (pathname.startsWith('/careers/apply')) {
    return { title: 'Apply for a Job at WE 4 U', description: 'Submit your application to WE 4 U (PVT) LTD.' };
  }
  if (pathname.startsWith('/careers/status')) {
    return { title: 'Job Application Status', description: 'Check the status of your WE 4 U job application.' };
  }
  if (pathname.startsWith('/privacy')) return PAGES['/privacy-policy'];
  if (pathname.startsWith('/terms')) return PAGES['/terms'];
  return PAGES[pathname] || {
    title: 'We 4 You',
    description: 'Identification wristbands and an office contact service for every region of Sri Lanka.',
  };
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let tag = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

export const Seo: React.FC = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const careers = careersSeoFor(pathname);
    const page = careers ?? pageFor(pathname);
    const fullTitle = careers ? careers.title : `${page.title} | ${SITE_NAME}`;
    const url = `${SITE}${pathname === '/' ? '/' : pathname}`;
    // Job pages and the careers list are indexable; application, status, invoice and admin pages are not.
    const noindex = pathname.startsWith('/admin') || (pathname.startsWith('/careers/') && !careers);
    document.title = fullTitle;
    upsertMeta('name', 'description', page.description);
    upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large, max-snippet:-1');
    upsertMeta('property', 'og:title', fullTitle);
    upsertMeta('property', 'og:description', page.description);
    upsertMeta('property', 'og:url', url);
    upsertMeta('property', 'og:type', 'website');
    upsertMeta('property', 'og:site_name', SITE_NAME);
    upsertMeta('property', 'og:locale', 'en_LK');
    upsertMeta('property', 'og:image', OG_IMAGE);
    upsertMeta('name', 'twitter:card', 'summary_large_image');
    upsertMeta('name', 'twitter:title', fullTitle);
    upsertMeta('name', 'twitter:description', page.description);
    upsertMeta('name', 'twitter:image', OG_IMAGE);

    // Page-specific structured data (job pages, careers list). Replaced on every navigation.
    let ld = document.head.querySelector('script#seo-jsonld') as HTMLScriptElement | null;
    if (careers) {
      if (!ld) {
        ld = document.createElement('script');
        ld.type = 'application/ld+json';
        ld.id = 'seo-jsonld';
        document.head.appendChild(ld);
      }
      ld.textContent = JSON.stringify(careers.jsonLd).replace(/</g, '\\u003c');
    } else if (ld) {
      ld.remove();
    }
    upsertMeta('name', 'geo.region', 'LK');
    upsertMeta('name', 'geo.placename', 'Sri Lanka');

    let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = url;
  }, [pathname]);

  return null;
};
