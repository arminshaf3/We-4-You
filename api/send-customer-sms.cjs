const { applyCors } = require('./_lib/cors.cjs');
const { sendMobitelSms } = require('./_lib/mobitelSms.cjs');

const EVENTS = new Set(['subscription_paid', 'band_purchased', 'device_registered', 'contact_received', 'contact_attempt']);

function messageFor(event, reference) {
  const ref = reference ? ` Ref ${reference}.` : '';
  switch (event) {
    case 'subscription_paid':
      return `We 4 You: Your subscription payment was received.${ref} Thank you. we4u.care`;
    case 'band_purchased':
      return `We 4 You: Your band purchase is confirmed.${ref} Register it at we4u.care/register`;
    case 'device_registered':
      return `We 4 You: Your band is registered.${ref} We will message you if someone reports it.`;
    case 'contact_attempt':
      return `We 4 You: Our office is trying to reach you about a band assistance report.${ref} Please answer or call us back.`;
    default:
      return `We 4 You: We received your message.${ref} Our office will contact you shortly. we4u.care`;
  }
}

module.exports = async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    const event = String(body.event || '');
    const phone = String(body.phone || '');
    const reference = String(body.reference || '').replace(/[^\w\- ]/g, '').slice(0, 40);
    if (!EVENTS.has(event)) {
      return res.status(400).json({ error: 'Unknown SMS event' });
    }

    const result = await sendMobitelSms(phone, messageFor(event, reference));
    return res.status(result.ok ? 200 : 502).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'SMS failed';
    return res.status(500).json({ ok: false, detail: message });
  }
};
