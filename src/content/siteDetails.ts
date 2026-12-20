/** Public contact and band details used across the website. */
export const SITE_URL = 'https://www.we4u.care';
export const EMERGENCY_HOTLINE = '+94 70 666 6866';
export const EMERGENCY_HOTLINE_TEL = '+94706666866';

export const BAND_CODE_FORMAT = 'SLK-A-000001';
export const BAND_CODE_FORMAT_LABEL = 'SLK-A-000001 to SLK-E-100000 (series A to E)';

export const SINGLE_WEARER_NOTE =
  'Each band is strictly for one person only. It must never be transferred to or shared with anyone else.';

export const OFFLINE_PRIVACY_NOTE =
  'Personal details and photos are not shown publicly online. Sensitive subscriber data is kept on our isolated, offline office server.';

const LEGACY_PHONE = /\+?1\s*\(?800\)?\s*555[-\s]*WE4U/i;

export function publicOfficePhone(value: string | undefined | null): string {
  if (!value || LEGACY_PHONE.test(value)) return EMERGENCY_HOTLINE;
  return value;
}

/**
 * Formats Sri Lankan band serials as SLK-A-000001.
 * Series letters are A to E, and each series runs up to 100,000.
 * Older codes are only uppercased so existing inventory can still be entered.
 */
export function normalizeBandCode(input: string): string {
  const clean = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.startsWith('SLK')) {
    const rest = clean.slice(3);
    const series = rest.charAt(0);
    const digits = rest.slice(1).replace(/\D/g, '').slice(0, 6);
    if (!series) return 'SLK';
    if (!digits) return `SLK-${series}`;
    return `SLK-${series}-${digits}`;
  }
  return input.toUpperCase().trim();
}

export function isValidSlkBandCode(input: string): boolean {
  const clean = input.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const match = /^SLK([A-E])(\d{1,6})$/.exec(clean);
  if (!match) return false;
  const number = Number(match[2]);
  return number >= 1 && number <= 100000;
}
