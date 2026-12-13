import { applyCors } from './_lib/cors.js';
import { sendMobitelSms } from './_lib/mobitelSms.js';
import {
  CareersError,
  clean,
  decodeFile,
  findApplication,
  makeToken,
  parseBody,
  patchApplication,
  smsReceiptText,
  uploadObject,
} from './_lib/careers.js';

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = parseBody(req);
    const row = await findApplication(body.reference, String(body.accessToken || ''));

    if (row.payment_status === 'paid') {
      throw new CareersError('This application is already paid. Nothing more is needed.', 409);
    }
    if (row.payment_status === 'under_review') {
      throw new CareersError('Your receipt is already being verified.', 409);
    }

    const receipt = decodeFile(body.receipt, ['jpg', 'png', 'webp', 'pdf'], 'The bank receipt');
    const receiptPath = `${row.reference}/receipt-${makeToken().slice(0, 8)}.${receipt.ext}`;
    await uploadObject(receiptPath, receipt.buffer, receipt.contentType);

    await patchApplication(row.id, {
      payment_method: 'bank',
      payment_status: 'under_review',
      status: 'payment_review',
      receipt_path: receiptPath,
      receipt_filename: receipt.name,
      bank_transfer_date: clean(body.transferDate, 30) || null,
      bank_reference: clean(body.bankReference, 60) || null,
      bank_payer_name: clean(body.payerName, 120) || null,
    });

    const sms = await sendMobitelSms(row.phone, smsReceiptText(row.reference)).catch(() => ({ ok: false }));
    return res.status(200).json({ ok: true, reference: row.reference, paymentStatus: 'under_review', smsSent: Boolean(sms.ok) });
  } catch (err) {
    if (err instanceof CareersError) return res.status(err.status).json({ error: err.message });
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Could not save the receipt' });
  }
}
