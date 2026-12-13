-- ==============================================================================
-- WE 4 U - CAREERS (part 2): SMS delivery log + PayHere details on each application.
-- Run once in the Supabase SQL editor of the PRODUCTION project (safe to re-run).
-- ==============================================================================

ALTER TABLE public.job_applications
  ADD COLUMN IF NOT EXISTS sms_status TEXT,          -- sent | failed
  ADD COLUMN IF NOT EXISTS sms_detail TEXT,          -- what Mobitel answered (shown in admin)
  ADD COLUMN IF NOT EXISTS sms_sent_at TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS payhere_method TEXT,      -- e.g. VISA, MASTER, EZCASH, from the PayHere callback
  ADD COLUMN IF NOT EXISTS payhere_card TEXT;        -- masked card number from PayHere
