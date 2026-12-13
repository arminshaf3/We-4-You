// Mobitel serves ESMS from this HTTPS gateway (its ?wsdl lists this address). The old
// http://smeapps.mobitel.lk:8585 address sits behind a firewall and answers 404, so SMS never left.
const DEFAULT_ESMS_URL = 'https://msmsenterpriseapi.mobitel.lk/EnterpriseSMSV3/EnterpriseSMSWS.php';

function esmsUrl() {
  return (process.env.MOBITEL_ESMS_URL || DEFAULT_ESMS_URL).trim();
}

const RESPONSE_CODES = {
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

export function toMobitelMsisdn(input) {
  const digits = String(input || '').replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('94') && digits.length >= 11) return digits;
  if (digits.startsWith('0') && digits.length >= 10) return `94${digits.slice(1)}`;
  if (digits.length === 9) return `94${digits}`;
  return null;
}

function xmlEscape(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function envelope(body) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ws="http://ws.esms.mobitel.lk/">
  <soapenv:Header/>
  <soapenv:Body>${body}</soapenv:Body>
</soapenv:Envelope>`;
}

async function soapCall(body) {
  const response = await fetch(esmsUrl(), {
    signal: AbortSignal.timeout(20000),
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
    const fault = (text.match(/<faultstring[^>]*>([\s\S]*?)<\/faultstring>/i) || [])[1];
    throw new Error((fault && fault.trim()) || 'Mobitel ESMS SOAP fault');
  }
  return text;
}

function firstTag(xml, tag) {
  const match = xml.match(new RegExp(`<(?:\\w+:)?${tag}[^>]*>([\\s\\S]*?)</(?:\\w+:)?${tag}>`, 'i'));
  return match ? match[1].trim() : '';
}


function aliasCandidates() {
  // MOBITEL_ESMS_ALIAS may hold one name or several separated by "|" (tried in order if Mobitel says "Invalid alias").
  const configured = (process.env.MOBITEL_ESMS_ALIAS || 'WE 4 U')
    .split('|')
    .map((value) => value.trim())
    .filter(Boolean);
  const out = [];
  for (const name of [...configured, 'WE 4 U', 'WE4U', 'We 4 U']) {
    if (!out.includes(name)) out.push(name);
  }
  return out;
}

async function sendOnce(sessionId, msisdn, text, alias) {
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
  return { code, detail: RESPONSE_CODES[code] || `Mobitel response ${code || 'unknown'}` };
}

/**
 * Sends one SMS. Never throws: always resolves to { ok, code?, detail, alias? } so callers can
 * store the real reason when a message does not go out.
 */
export async function sendMobitelSms(rawPhone, message) {
  const username = process.env.MOBITEL_ESMS_USERNAME || '';
  const password = process.env.MOBITEL_ESMS_PASSWORD || '';
  if (!username || !password) {
    return { ok: false, detail: 'Mobitel SMS is not configured on Vercel (username/password missing)' };
  }

  const msisdn = toMobitelMsisdn(rawPhone);
  if (!msisdn) {
    return { ok: false, detail: 'Phone number must be a Sri Lankan mobile number' };
  }

  const text = String(message || '').replace(/[{}\[\]\\^|~]/g, ' ').trim().slice(0, 160);
  if (!text) return { ok: false, detail: 'Message is empty' };

  let sessionId = '';
  try {
    const userXml = `<username>${xmlEscape(username)}</username><password>${xmlEscape(password)}</password>`;
    const sessionXml = await soapCall(`<ws:createSession><user>${userXml}</user></ws:createSession>`);
    sessionId = firstTag(sessionXml, 'sessionId') || firstTag(sessionXml, 'return');
    if (!sessionId || sessionId.includes('<')) {
      const result = { ok: false, detail: 'Mobitel login failed (check MOBITEL_ESMS_USERNAME / PASSWORD)' };
      console.error('[sms]', result.detail);
      return result;
    }

    let last = { ok: false, detail: 'No sender alias was tried' };
    for (const alias of aliasCandidates()) {
      const sent = await sendOnce(sessionId, msisdn, text, alias);
      last = { ok: sent.code === '200', code: sent.code, detail: sent.detail, alias };
      if (last.ok) return last;
      // Only a bad sender mask is worth retrying with another spelling.
      if (sent.code !== '169') break;
    }
    console.error('[sms] not sent', last.code, last.detail, last.alias);
    return last;
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Mobitel request failed';
    console.error('[sms] error', detail);
    return { ok: false, detail: `Mobitel request failed: ${detail}` };
  } finally {
    if (sessionId) {
      await soapCall(`<ws:closeSession><session><sessionId>${xmlEscape(sessionId)}</sessionId></session></ws:closeSession>`).catch(() => {});
    }
  }
}
