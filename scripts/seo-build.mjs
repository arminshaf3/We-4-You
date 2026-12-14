/**
 * Runs automatically after `npm run build` (npm "postbuild").
 *
 *  1. Writes sitemap.xml (static pages + every job page) to dist/ and public/.
 *  2. Pre-renders /careers and every /careers/jobs/:id page as static HTML with its own title,
 *     description, canonical URL, Open Graph tags, JSON-LD and readable content. Crawlers that do not
 *     run JavaScript (Bing, social link previews, many AI crawlers) then see real page content.
 *     React replaces the static content as soon as the app loads.
 *
 * Job data comes from src/content/careers.ts via src/content/careersSeo.ts, so adding a job there is enough.
 */
import { build } from 'esbuild';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

if (!existsSync(join(dist, 'index.html'))) {
  console.error('[seo-build] dist/index.html not found. Run "vite build" first.');
  process.exit(1);
}

// Load the TypeScript content module without a separate TS runtime.
const bundled = await build({
  entryPoints: [join(root, 'src/content/careersSeo.ts')],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  logLevel: 'silent',
});
const seo = await import(`data:text/javascript;base64,${Buffer.from(bundled.outputFiles[0].text).toString('base64')}`);
const { SITE_URL, OG_IMAGE, JOBS, careersSeo, jobSeo, jobPath, CAREERS_FAQ } = seo;

const esc = (value) =>
  String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------------------------------------------------------------- sitemap
const today = new Date().toISOString().slice(0, 10);
const staticPages = [
  ['/', 'weekly', '1.0'],
  ['/about', 'monthly', '0.8'],
  ['/how-it-works', 'monthly', '0.8'],
  ['/subscriptions', 'weekly', '0.9'],
  ['/register', 'weekly', '0.9'],
  ['/contact', 'monthly', '0.7'],
  ['/found-band', 'monthly', '0.8'],
  ['/careers', 'weekly', '0.8'],
  ['/faq', 'monthly', '0.6'],
  ['/we4u', 'monthly', '0.9'],
  ['/privacy-policy', 'yearly', '0.3'],
  ['/terms', 'yearly', '0.3'],
  ['/return-policy', 'yearly', '0.3'],
];
const urls = [...staticPages, ...JOBS.map((job) => [jobPath(job), 'weekly', '0.6'])];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    ([path, freq, priority]) =>
      `  <url><loc>${SITE_URL}${path === '/' ? '/' : path}</loc><lastmod>${today}</lastmod><changefreq>${freq}</changefreq><priority>${priority}</priority></url>`,
  )
  .join('\n')}
</urlset>
`;
writeFileSync(join(dist, 'sitemap.xml'), sitemap);
if (existsSync(join(root, 'public'))) writeFileSync(join(root, 'public/sitemap.xml'), sitemap);

// ---------------------------------------------------------------- pre-render
const template = readFileSync(join(dist, 'index.html'), 'utf8');

function setMeta(html, attr, key, content) {
  const tag = `<meta ${attr}="${key}" content="${esc(content)}" />`;
  const pattern = new RegExp(`<meta\\s+${attr}="${key}"[^>]*>`, 'i');
  return pattern.test(html) ? html.replace(pattern, () => tag) : html.replace('</head>', () => `    ${tag}\n  </head>`);
}

function listHtml(items) {
  return `<ul>${items.map((item) => `<li>${esc(item)}</li>`).join('')}</ul>`;
}

function render(meta, bodyHtml) {
  let html = template;
  const url = `${SITE_URL}${meta.path}`;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${esc(meta.title)}</title>`);
  html = setMeta(html, 'name', 'description', meta.description);
  html = setMeta(html, 'name', 'robots', 'index, follow, max-image-preview:large, max-snippet:-1');
  html = setMeta(html, 'property', 'og:title', meta.title);
  html = setMeta(html, 'property', 'og:description', meta.description);
  html = setMeta(html, 'property', 'og:url', url);
  html = setMeta(html, 'property', 'og:image', OG_IMAGE);
  html = setMeta(html, 'name', 'twitter:title', meta.title);
  html = setMeta(html, 'name', 'twitter:description', meta.description);
  html = setMeta(html, 'name', 'twitter:image', OG_IMAGE);
  html = html.replace(/<link rel="canonical"[^>]*>/i, `<link rel="canonical" href="${url}" />`);
  const ld = `<script type="application/ld+json" id="seo-jsonld">${JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c')}</script>`;
  html = html.replace('</head>', () => `    ${ld}\n  </head>`);
  html = html.replace('<div id="root"></div>', () => `<div id="root">${bodyHtml}</div>`);
  return html;
}

function write(path, html) {
  const target = join(dist, path.replace(/^\//, ''), 'index.html');
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, html);
}

// /careers
const listMeta = careersSeo();
write(
  '/careers',
  render(
    listMeta,
    `<main style="max-width:880px;margin:0 auto;padding:24px;font-family:Inter,Arial,sans-serif">
<h1>Careers at WE 4 U (PVT) LTD</h1>
<p>${esc(listMeta.description)}</p>
<h2>Open positions</h2>
<ul>${JOBS.map(
      (job) =>
        `<li><a href="${jobPath(job)}">${esc(job.title)}</a> – ${esc(job.type)}, ${esc(job.location)}. ${esc(job.summary)}</li>`,
    ).join('')}</ul>
<h2>Careers FAQ</h2>
${CAREERS_FAQ.map((item) => `<h3>${esc(item.question)}</h3><p>${esc(item.answer)}</p>`).join('')}
</main>`,
  ),
);

// /careers/jobs/:id
for (const job of JOBS) {
  const meta = jobSeo(job);
  write(
    jobPath(job),
    render(
      meta,
      `<main style="max-width:880px;margin:0 auto;padding:24px;font-family:Inter,Arial,sans-serif">
<nav><a href="/">Home</a> / <a href="/careers">Careers</a> / ${esc(job.title)}</nav>
<h1>${esc(job.title)}</h1>
<p>${esc(job.type)} – ${esc(job.location)} – ${esc(job.level)} level – ${esc(job.department)}</p>
<p>${esc(job.summary)}</p>
<h2>What you will do</h2>${listHtml(job.responsibilities)}
<h2>What we look for</h2>${listHtml(job.requirements)}
<h2>How to apply</h2>
<p>Apply online at <a href="/careers/apply/${job.id}">we4u.care</a>. A one-time application fee of LKR 1,000 applies; your application is submitted once the payment is confirmed.</p>
</main>`,
    ),
  );
}

console.log(`[seo-build] sitemap with ${urls.length} URLs; pre-rendered /careers and ${JOBS.length} job pages.`);
