-- Optional database update for Sri Lanka pricing and the 3-month payment grace period.
-- The website also saves the monthly and annual plan rows through /api/plans-sync.
-- The grace-period status rule below changes a database function, so it only applies after this file is run.

INSERT INTO public.plans (id, name, duration_months, price, price_formatted, currency, description, features, is_active, is_provisional)
VALUES
  ('plan_monthly', 'Monthly Plan', 1, 150.00, 'LKR 150.00 / month', 'LKR',
   'LKR 5 per day, billed monthly (LKR 150 for 30 days). Includes a 3-month payment grace period with no service cut-off during that period.',
   '["LKR 5 per day","Office contact service for the registered wearer","3-month payment grace period with no service cut-off","Each band is for one person only"]'::jsonb,
   true, false),
  ('plan_annual', 'Annual Plan', 12, 1460.00, 'LKR 1,460.00 / year', 'LKR',
   'LKR 4 per day (LKR 1,460 for 365 days). Includes a first-month-free annual offer and multi-child discounts. There is a 3-month payment grace period, and annual plans do not receive renewal reminders.',
   '["LKR 4 per day","First-month-free annual offer","Multi-child discounts available","3-month payment grace period with no service cut-off","No annual renewal reminders","Each band is for one person only"]'::jsonb,
   true, false)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  duration_months = EXCLUDED.duration_months,
  price = EXCLUDED.price,
  price_formatted = EXCLUDED.price_formatted,
  currency = EXCLUDED.currency,
  description = EXCLUDED.description,
  features = EXCLUDED.features,
  is_active = true,
  is_provisional = false;

UPDATE public.plans
SET is_active = false
WHERE id IN ('plan_2year', 'plan_3year', 'PLAN-2YEAR', 'PLAN-GUARDIAN-PLUS');

-- Keep subscriptions active during the 3 months after expiry.
CREATE OR REPLACE FUNCTION public.sync_subscription_statuses_atomic_internal()
RETURNS JSONB AS $$
DECLARE
  v_updated_expiring INTEGER := 0;
  v_updated_expired INTEGER := 0;
  v_restored INTEGER := 0;
BEGIN
  WITH restored AS (
    UPDATE public.subscriptions
    SET status = 'active', updated_at = now()
    WHERE status = 'expired'
      AND expiry_date >= (CURRENT_DATE - interval '3 months')
    RETURNING id
  )
  SELECT count(*) INTO v_restored FROM restored;

  WITH upd_expiring AS (
    UPDATE public.subscriptions
    SET status = 'expiring_soon', updated_at = now()
    WHERE status = 'active'
      AND expiry_date <= (CURRENT_DATE + interval '30 days')
      AND expiry_date >= (CURRENT_DATE - interval '3 months')
    RETURNING id
  )
  SELECT count(*) INTO v_updated_expiring FROM upd_expiring;

  WITH upd_expired AS (
    UPDATE public.subscriptions
    SET status = 'expired', updated_at = now()
    WHERE status IN ('active', 'expiring_soon')
      AND expiry_date < (CURRENT_DATE - interval '3 months')
    RETURNING id
  )
  SELECT count(*) INTO v_updated_expired FROM upd_expired;

  RETURN jsonb_build_object(
    'success', true,
    'restored_in_grace_count', v_restored,
    'expiring_soon_count', v_updated_expiring,
    'expired_count', v_updated_expired,
    'message', 'Subscription coverage statuses synchronized with a 3-month grace period.'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
