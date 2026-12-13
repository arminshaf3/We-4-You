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
