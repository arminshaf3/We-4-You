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
