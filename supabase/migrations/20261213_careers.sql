-- ==============================================================================
-- WE 4 U - CAREERS: job applications, application-fee payments, CV/receipt storage
-- Run once in the Supabase SQL editor of the PRODUCTION project.
-- Applications are written by the Vercel API (service role). The public never
-- gets direct table access; only admin/support staff can read or update rows.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.job_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference TEXT NOT NULL UNIQUE,
  access_token TEXT NOT NULL,

  job_id TEXT NOT NULL,
  job_title TEXT NOT NULL,
  department TEXT,

  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT,
  nic TEXT,
  education TEXT,
  experience_years TEXT,
  current_employer TEXT,
  expected_salary TEXT,
  available_from TEXT,
  linkedin_url TEXT,

  answers JSONB NOT NULL DEFAULT '[]'::jsonb,

  cv_path TEXT,
  cv_filename TEXT,

  payment_method TEXT NOT NULL CHECK (payment_method IN ('payhere', 'bank')),
  -- pending | awaiting_receipt | under_review | paid | rejected | failed
  payment_status TEXT NOT NULL DEFAULT 'pending',
  amount NUMERIC(10, 2) NOT NULL DEFAULT 1000,
  currency TEXT NOT NULL DEFAULT 'LKR',
  payment_ref TEXT,
  receipt_path TEXT,
  receipt_filename TEXT,
  bank_transfer_date TEXT,
  bank_reference TEXT,
  bank_payer_name TEXT,
  paid_at TIMESTAMP WITH TIME ZONE,
  verified_by TEXT,

  -- pending_payment | payment_review | submitted | reviewing | shortlisted
  -- | interview | offered | hired | rejected | withdrawn
  status TEXT NOT NULL DEFAULT 'pending_payment',
  admin_notes TEXT,

  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS job_applications_status_idx ON public.job_applications (status);
CREATE INDEX IF NOT EXISTS job_applications_payment_idx ON public.job_applications (payment_status);
CREATE INDEX IF NOT EXISTS job_applications_email_idx ON public.job_applications (lower(email));
CREATE INDEX IF NOT EXISTS job_applications_created_idx ON public.job_applications (created_at DESC);

CREATE OR REPLACE FUNCTION public.job_applications_touch()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS job_applications_touch_trg ON public.job_applications;
CREATE TRIGGER job_applications_touch_trg
BEFORE UPDATE ON public.job_applications
FOR EACH ROW EXECUTE FUNCTION public.job_applications_touch();

ALTER TABLE public.job_applications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "staff_read_job_applications" ON public.job_applications;
CREATE POLICY "staff_read_job_applications" ON public.job_applications
FOR SELECT TO authenticated
USING (public.is_support_or_admin());

DROP POLICY IF EXISTS "staff_update_job_applications" ON public.job_applications;
CREATE POLICY "staff_update_job_applications" ON public.job_applications
FOR UPDATE TO authenticated
USING (public.is_support_or_admin())
WITH CHECK (public.is_support_or_admin());

DROP POLICY IF EXISTS "admin_delete_job_applications" ON public.job_applications;
CREATE POLICY "admin_delete_job_applications" ON public.job_applications
FOR DELETE TO authenticated
USING (public.is_admin());

-- Staff dashboards update live
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND tablename = 'job_applications'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.job_applications;
  END IF;
END $$;

-- Private bucket for CVs and bank receipts (uploaded only by the Vercel API)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'career-files',
  'career-files',
  false,
  5242880,
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Staff can read career files" ON storage.objects;
CREATE POLICY "Staff can read career files" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'career-files' AND public.is_support_or_admin());
