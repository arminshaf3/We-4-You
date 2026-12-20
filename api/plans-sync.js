import { applyCors } from './_lib/cors.js';
import { supabaseRest } from './_lib/supabaseAdmin.js';
import { ANNUAL_PLAN, MONTHLY_PLAN } from './_lib/billing.js';

/**
 * Saves the Sri Lanka monthly and annual plans so registration can reference them.
 * Runs with the server key; it does not change table structure.
 */
export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(200).json({ ok: false, reason: 'Service role key is not configured' });
  }

  try {
    for (const plan of [MONTHLY_PLAN, ANNUAL_PLAN]) {
      const response = await supabaseRest('plans?on_conflict=id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(plan),
      });
      if (!response.ok) {
        return res.status(502).json({ ok: false, reason: `Could not save ${plan.name}` });
      }
    }
    await supabaseRest('plans?id=in.(plan_2year,plan_3year,PLAN-2YEAR,PLAN-GUARDIAN-PLUS)', {
      method: 'PATCH',
      headers: { Prefer: 'return=minimal' },
      body: JSON.stringify({ is_active: false }),
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(500).json({ ok: false, reason: err instanceof Error ? err.message : 'Plan sync failed' });
  }
}
