import { supabase } from '../lib/supabase';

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
  const { data, error } = await supabase.functions.invoke('payhere-start', { body: input });
  if (error) {
    throw new Error(error.message || 'Could not reach the payment service');
  }
  if (!data?.configured) {
    const missing = Array.isArray(data?.missing) ? data.missing.join(', ') : 'PayHere merchant details';
    throw new Error(`PayHere is not ready yet. Add ${missing} in the Supabase function secrets, then try again.`);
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
