function supabaseUrl() {
  return process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
}

function supabaseKey() {
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  );
}

async function supabaseRest(path, init = {}) {
  const url = supabaseUrl();
  const key = supabaseKey();
  if (!url || !key) {
    throw new Error(
      'Supabase URL/key missing on Vercel. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (or keep VITE_SUPABASE_* for plan reads).',
    );
  }
  const headers = new Headers(init.headers || {});
  headers.set('apikey', key);
  headers.set('Authorization', `Bearer ${key}`);
  if (!headers.has('Content-Type') && init.body) headers.set('Content-Type', 'application/json');
  if (!headers.has('Prefer')) headers.set('Prefer', 'return=representation');
  return fetch(`${url.replace(/\/$/, '')}/rest/v1/${path.replace(/^\//, '')}`, {
    ...init,
    headers,
  });
}

module.exports = { supabaseRest };
