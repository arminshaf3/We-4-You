import { SUPPORT_WHATSAPP } from './careers';

/**
 * Preview of the interview invitation SMS shown in the admin panel.
 * Must stay identical to smsInterviewText() in api/_lib/careers.js, which builds the message that is really sent.
 */

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function interviewDateLabel(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate || '');
  if (!m) return '';
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export function interviewTimeLabel(hhmm: string): string {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm || '');
  if (!m) return '';
  const h = Number(m[1]);
  return `${h % 12 === 0 ? 12 : h % 12}:${m[2]}${h >= 12 ? 'PM' : 'AM'}`;
}

function shortTitle(title: string): string {
  const t = title.replace(/\s+/g, ' ').trim().slice(0, 80).replace(/\s*\([^)]*\)/g, '').trim();
  return t.length > 30 ? `${t.slice(0, 29).trim()}...` : t;
}

export interface InterviewSlot {
  date: string; // YYYY-MM-DD
  start: string; // HH:MM
  end: string; // HH:MM
  location: string;
}

export function buildInterviewSms(
  applicant: { jobTitle: string; reference: string },
  slot: InterviewSlot,
): { text: string; venueShortened: boolean } {
  const when = `${interviewDateLabel(slot.date)}, ${interviewTimeLabel(slot.start)}-${interviewTimeLabel(slot.end)}`;
  const build = (venue: string) =>
    `WE 4 U: Interview for ${shortTitle(applicant.jobTitle)} on ${when}. Venue: ${venue}. Ref ${applicant.reference}. Call ${SUPPORT_WHATSAPP}.`;
  let venue = slot.location.replace(/\s+/g, ' ').trim().slice(0, 120);
  let venueShortened = false;
  const over = build(venue).length - 160;
  if (over > 0) {
    const keep = Math.max(4, venue.length - over - 3);
    venue = `${venue.slice(0, keep).trim()}...`;
    venueShortened = true;
  }
  return { text: build(venue).slice(0, 160), venueShortened };
}
