export interface PayHereStartInput {
  planId: string;
  firstName: string;
  lastName?: string;
  email: string;
  phone: string;
  address?: string;
  city?: string;
  registrationId?: string;
  bandCode?: string;
}

export async function startPayHereCheckout(input: PayHereStartInput): Promise<void> {
  const response = await fetch('/api/payhere-start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  let data: any = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new Error(data?.error || `Payment service error (${response.status}). Redeploy Vercel after setting PayHere env vars.`);
  }
  if (!data?.configured) {
    const missing = Array.isArray(data?.missing) ? data.missing.join(', ') : 'PayHere merchant details';
    throw new Error(`PayHere is not ready yet. Add ${missing} in Vercel Environment Variables, then redeploy.`);
  }
  if (!data.checkoutUrl || !data.fields) {
    throw new Error(data?.error || 'PayHere did not return a checkout session');
  }

  const form = document.createElement('form');
  form.method = 'POST';
  form.action = data.checkoutUrl;
  Object.entries(data.fields as Record<string, string>).forEach(([name, value]) => {
    const field = document.createElement('input');
    field.type = 'hidden';
    field.name = name;
    field.value = String(value ?? '');
    form.appendChild(field);
  });
  document.body.appendChild(form);
  form.submit();
}

export function splitPersonName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts[0] || 'Customer',
    lastName: parts.slice(1).join(' ') || parts[0] || 'Customer',
  };
}
