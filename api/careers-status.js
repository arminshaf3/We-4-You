import { applyCors } from './_lib/cors.js';
import { CareersError, findApplication, invoiceNo } from './_lib/careers.js';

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
      // Invoice details are only returned once the fee is confirmed as paid.
      invoice:
        row.payment_status === 'paid'
          ? {
              number: invoiceNo(row.reference),
              issuedAt: row.paid_at || row.updated_at || row.created_at,
              applicantName: row.full_name,
              email: row.email,
              phone: row.phone,
              paymentMethod: row.payment_method,
              paymentRef: row.payment_method === 'bank' ? row.bank_reference || null : row.payment_ref || null,
              cardMethod: row.payhere_method || null,
              department: row.department || null,
            }
          : null,
    });
  } catch (err) {
    if (err instanceof CareersError) return res.status(err.status).json({ error: err.message });
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Could not load the application' });
  }
}
