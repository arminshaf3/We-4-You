/**
 * Mobitel Enterprise SMS V3 (ESMS APIV3).
 * SOAP service: http://smeapps.mobitel.lk:8585/EnterpriseSMSV3/EnterpriseSMSWS
 * Message type 0 = normal transactional SMS. Message type 1 = promotional.
 * Numbers must be 947XXXXXXX.
 */

const ESMS_URL = 'http://smeapps.mobitel.lk:8585/EnterpriseSMSV3/EnterpriseSMSWS';

const RESPONSE_CODES: Record<string, string> = {
  '200': 'Message sent OK',
  '151': 'Invalid session',
  '152': 'Session is still in use for the previous request',
  '155': 'Service halted',
  '156': 'Other-network messaging disabled',
  '157': 'IDD messages disabled',
  '159': 'Failed credit check',
  '160': 'No message found',
  '161': 'Message exceeds 160 characters',
  '162': 'Invalid message type',
  '164': 'Invalid group',
  '165': 'No recipients found',
  '166': 'Recipient list exceeds the allowed limit',
  '167': 'Invalid long number',
  '168': 'Invalid short code',
  '169': 'Invalid alias',
  '170': 'Blacklisted numbers in the list',
  '171': 'Non-whitelisted numbers in the list',
  '175': 'Deprecated method',
};

export function mobitelConfigured(): boolean {
  return Boolean(Deno.env.get('MOBITEL_ESMS_USERNAME') && Deno.env.get('MOBITEL_ESMS_PASSWORD') && Deno.env.get('MOBITEL_ESMS_ALIAS'));
}

export function toMobitelMsisdn(input: string): string | null {
  const digits = String(input || '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('94') && digits.length >= 11) return digits;
  if (digits.startsWith('0') && digits.length >= 10) return `94${digits.slice(1)}`;
  if (digits.length === 9) return `94${digits}`;
  return null;
}

function xmlEscape(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function envelope(body: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ws="http://ws.esms.mobitel.lk/">
  <soapenv:Header/>
  <soapenv:Body>${body}</soapenv:Body>
</soapenv:Envelope>`;
}

async function soapCall(body: string): Promise<string> {
  const response = await fetch(ESMS_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'text/xml; charset=utf-8',
      SOAPAction: '""',
    },
    body: envelope(body),
  });
  const text = await response.text();
  if (!response.ok && !text.includes('Envelope')) {
    throw new Error(`Mobitel ESMS HTTP ${response.status}`);
  }
  if (/faultstring/i.test(text)) {
    const fault = text.match(/<faultstring[^>]*>([\s\S]*?)<\/faultstring>/i)?.[1]?.trim();
    throw new Error(fault || 'Mobitel ESMS SOAP fault');
  }
  return text;
}

function firstTag(xml: string, tag: string): string {
  const match = xml.match(new RegExp(`<(?:\\w+:)?${tag}[^>]*>([\\s\\S]*?)</(?:\\w+:)?${tag}>`, 'i'));
  return match ? match[1].trim() : '';
}

export async function sendMobitelSms(rawPhone: string, message: string): Promise<{ ok: boolean; code?: string; detail: string }> {
  const username = Deno.env.get('MOBITEL_ESMS_USERNAME') || '';
  const password = Deno.env.get('MOBITEL_ESMS_PASSWORD') || '';
  const alias = Deno.env.get('MOBITEL_ESMS_ALIAS') || '';
  if (!username || !password || !alias) {
    return { ok: false, detail: 'Mobitel SMS is not configured' };
  }

  const msisdn = toMobitelMsisdn(rawPhone);
  if (!msisdn) {
    return { ok: false, detail: 'Phone number must be a Sri Lankan mobile number' };
  }

  const text = message.replace(/[{}\[\]\\^|~]/g, ' ').trim().slice(0, 160);
  if (!text) return { ok: false, detail: 'Message is empty' };

  const userXml = `<id></id><username>${xmlEscape(username)}</username><password>${xmlEscape(password)}</password><customer></customer>`;

  const sessionXml = await soapCall(`<ws:createSession><user>${userXml}</user></ws:createSession>`);
  const sessionId = firstTag(sessionXml, 'sessionId') || firstTag(sessionXml, 'return');
  if (!sessionId || sessionId.includes('<')) {
    return { ok: false, detail: 'Mobitel login did not return a session' };
  }

  try {
    const sentXml = await soapCall(`
      <ws:sendMessages>
        <session>
          <sessionId>${xmlEscape(sessionId)}</sessionId>
          <isActive>true</isActive>
        </session>
        <smsMessage>
          <message>${xmlEscape(text)}</message>
          <recipients>${xmlEscape(msisdn)}</recipients>
          <sender>${xmlEscape(alias)}</sender>
          <messageType>0</messageType>
        </smsMessage>
      </ws:sendMessages>`);

    const code = firstTag(sentXml, 'return');
    const detail = RESPONSE_CODES[code] || `Mobitel response ${code || 'unknown'}`;
    return { ok: code === '200', code, detail };
  } finally {
    await soapCall(`<ws:closeSession><session><sessionId>${xmlEscape(sessionId)}</sessionId></session></ws:closeSession>`).catch(() => {});
  }
}
