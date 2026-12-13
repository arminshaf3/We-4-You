# PayHere + Mobitel SMS on Vercel

Payment and SMS no longer need Supabase Edge Functions. After this deploy, set secrets in **Vercel → Project → Settings → Environment Variables** (Production + Preview), then **Redeploy**.

## Required (server only — do not use `VITE_` prefix)

| Variable | Notes |
|---|---|
| `PAYHERE_MERCHANT_ID` | Live merchant ID |
| `PAYHERE_MERCHANT_SECRET` | Live merchant secret for `we4u.care` / `www.we4u.care` |
| `PAYHERE_SANDBOX` | `false` for live |
| `PUBLIC_SITE_URL` | `https://www.we4u.care` |
| `MOBITEL_ESMS_USERNAME` | Mobitel ESMS username |
| `MOBITEL_ESMS_PASSWORD` | Mobitel ESMS password |
| `MOBITEL_ESMS_ALIAS` | `WE 4 U` |

## Already used by the frontend

| Variable | Notes |
|---|---|
| `VITE_SUPABASE_URL` | Existing |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Existing |

## Recommended (so PayHere notify updates payment rows)

| Variable | Notes |
|---|---|
| `SUPABASE_URL` | Same project URL as `VITE_SUPABASE_URL` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → `service_role` |

## Endpoints after deploy

API handlers are ESM (`.js`) under `/api`. Vercel only registers those as serverless functions for this project — `.cjs` routes previously returned `404 NOT_FOUND`.

- `POST /api/payhere-start` — builds signed PayHere checkout (secret stays on server)
- `POST /api/payhere-notify` — PayHere server callback + payment SMS
- `POST /api/send-customer-sms` — registration / contact SMS

After merging, open Vercel Deployments and confirm the latest Production deploy succeeded. Then test `https://www.we4u.care/api/payhere-start` with a POST; it should return JSON (missing env vars is OK), not a Vercel `404 NOT_FOUND` HTML page.

In PayHere Integrations, allow domain `we4u.care` and `www.we4u.care`. Notify URL used by the app: `https://www.we4u.care/api/payhere-notify`.

Live PayHere rejects amounts below **LKR 20.00**. Keep every active plan at 20.00 or higher (a LKR 10.00 test price will open PayHere then fail with a merchant minimum-amount error).

## Careers (job applications, LKR 1,000 fee)

Public pages: `/careers`, `/careers/apply/:jobId`, `/careers/status`. Staff page: **Admin → Job Applications**.

**One-time setup by the developer (production Supabase project `qazflguhczceidcxwtlx`):**

1. Run `supabase/migrations/20261213_careers.sql` in the Supabase SQL editor. It creates the `job_applications` table (staff-only RLS) and the private `career-files` bucket (CVs and bank receipts).
2. On Vercel, make sure these exist (Production + Preview), then redeploy:
   - `SUPABASE_URL` (same as `VITE_SUPABASE_URL`)
   - `SUPABASE_SERVICE_ROLE_KEY` (required: applications are written server-side only)
   - `VITE_SUPABASE_PUBLISHABLE_KEY` (already used by the site; the API uses it to verify staff tokens)
   - `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`, `PUBLIC_SITE_URL`
   - `MOBITEL_ESMS_USERNAME`, `MOBITEL_ESMS_PASSWORD`, `MOBITEL_ESMS_ALIAS=WE 4 U`

**How payment works**

- PayHere: `/api/careers-apply` stores the application as `pending_payment`, PayHere calls `/api/payhere-notify` with order id `JOB-XXXXXXXX`, and only a verified LKR 1,000+ payment marks it `paid` / `submitted` and sends the SMS.
- Bank (HNB 144020186518, We 4 U Pvt Ltd, Thirunalvely): the applicant must upload a receipt (`/api/careers-receipt`). Staff open the application in the admin panel, view the receipt, and press **Mark paid & send SMS** (`/api/careers-admin`). Rejecting a receipt SMSes the applicant a re-upload link.

**SMS**: all messages use the Mobitel sender mask `WE 4 U`.

Job roles and their questions live in `src/content/careers.ts`. Keep the job ids in sync if you rename one (the API accepts ids matching `[a-z0-9-]`).

### Update 2026-12-13: why SMS was not arriving, and invoices

- **Root cause of missing SMS:** the code called Mobitel at `http://smeapps.mobitel.lk:8585/...`, which Mobitel's firewall answers with `404`. Mobitel's current SOAP gateway is `https://msmsenterpriseapi.mobitel.lk/EnterpriseSMSV3/EnterpriseSMSWS.php`. This is now the default; override with `MOBITEL_ESMS_URL` only if Mobitel gives you a different address. This also fixes the registration / subscription / contact SMS.
- **Sender mask:** `MOBITEL_ESMS_ALIAS` (default `WE 4 U`). If Mobitel answers "Invalid alias" (169), the code retries `WE4U` and `We 4 U`; you can list several spellings separated by `|`. The mask must be approved on your Mobitel account.
- Run `supabase/migrations/20261214_careers_sms_invoice.sql` (adds SMS-log and PayHere-detail columns).
- Every careers SMS result is stored on the application and shown in **Admin -> Job Applications** (with a **Resend SMS** button), so a failure shows the real Mobitel reason.
- **PayHere vs bank:** a signed PayHere callback marks the row `payment_method = payhere` with the PayHere payment ID, card brand and masked card. Bank rows are only paid after staff verify the receipt.
- **Invoice:** after payment the SMS contains `we4u.care/i/<ref>/<token>`, a printable invoice/receipt page (also linked from the status page and the admin panel).
- **Not paid reminder:** in Admin -> Job Applications, unpaid rows have a **Not paid - SMS customer** button. It texts the applicant (to the number they gave) that the payment is not verified, with a link (/p/<ref>/<token>) to pay again by PayHere (/api/careers-pay, no CV re-upload) or bank transfer, and the WhatsApp number 0770776666 for proof if they already paid.
