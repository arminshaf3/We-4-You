-- ==============================================================================
-- WE 4 U - CAREERS (part 3): interview scheduling.
-- Run once in the Supabase SQL editor of the PRODUCTION project (safe to re-run).
-- ==============================================================================

ALTER TABLE public.job_applications
  ADD COLUMN IF NOT EXISTS interview_date DATE,
  ADD COLUMN IF NOT EXISTS interview_start TEXT,      -- HH:MM (24h, Sri Lanka time)
  ADD COLUMN IF NOT EXISTS interview_end TEXT,        -- HH:MM (24h, Sri Lanka time)
  ADD COLUMN IF NOT EXISTS interview_location TEXT,
  ADD COLUMN IF NOT EXISTS interview_notified_at TIMESTAMP WITH TIME ZONE;
