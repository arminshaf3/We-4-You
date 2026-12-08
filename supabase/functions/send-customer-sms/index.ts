import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { corsHeaders } from '../_shared/requireStaff.ts';
import { sendMobitelSms } from '../_shared/mobitelSms.ts';

const EVENTS = new Set(['subscription_paid', 'band_purchased', 'device_registered', 'contact_received', 'contact_attempt']);

function messageFor(event: string, reference: string): string {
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

serve(async (req) => {
  const headers = corsHeaders(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers });

  try {
    const body = await req.json();
    const event = String(body.event || '');
    const phone = String(body.phone || '');
    const reference = String(body.reference || '').replace(/[^\w\- ]/g, '').slice(0, 40);
    if (!EVENTS.has(event)) {
      return new Response(JSON.stringify({ error: 'Unknown SMS event' }), {
        status: 400,
        headers: { ...headers, 'Content-Type': 'application/json' },
      });
    }

    const result = await sendMobitelSms(phone, messageFor(event, reference));
    return new Response(JSON.stringify(result), {
      status: result.ok ? 200 : 502,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'SMS failed';
    return new Response(JSON.stringify({ ok: false, detail: message }), {
      status: 500,
      headers: { ...headers, 'Content-Type': 'application/json' },
    });
  }
});
