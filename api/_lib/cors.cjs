const ALLOWED = new Set([
  'https://we4u.care',
  'https://www.we4u.care',
  ...(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean),
]);

function applyCors(req, res) {
  const origin = (req.headers && req.headers.origin) || '';
  const local = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
  const vercel = /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(origin);
  const allow = origin && (local || vercel || ALLOWED.has(origin)) ? origin : 'https://www.we4u.care';
  res.setHeader('Access-Control-Allow-Origin', allow);
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'authorization, content-type, apikey, x-client-info');
  res.setHeader('Vary', 'Origin');
}

module.exports = { applyCors };
