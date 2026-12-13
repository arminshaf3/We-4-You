import { applyCors } from './_lib/cors.js';
import { CareersError, findApplication } from './_lib/careers.js';

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const row = await findApplication(req.query && req.query.ref, String((req.query && req.query.t) || ''));
    return res.status(200).json({
      reference: row.reference,
      jobTitle: row.job_title,
      paymentMethod: row.payment_method,
      paymentStatus: row.payment_status,
      status: row.status,
      amount: Number(row.amount || 0),
      currency: row.currency || 'LKR',
    });
  } catch (err) {
    if (err instanceof CareersError) return res.status(err.status).json({ error: err.message });
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Could not load the application' });
  }
}
