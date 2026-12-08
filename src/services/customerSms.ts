import { supabase } from '../lib/supabase';

export type CustomerSmsEvent =
  | 'subscription_paid'
  | 'band_purchased'
  | 'device_registered'
  | 'contact_received'
  | 'contact_attempt';

export async function notifyCustomer(event: CustomerSmsEvent, phone: string, reference?: string): Promise<void> {
  if (!phone.trim()) return;
  try {
    await supabase.functions.invoke('send-customer-sms', {
      body: { event, phone: phone.trim(), reference: reference || '' },
    });
  } catch {
    // The page flow should continue even if the SMS gateway is briefly unavailable.
  }
}
