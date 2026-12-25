import { createHmac, timingSafeEqual } from "crypto";
import { googleCalendarUrl, icsFor } from "@/lib/events";

// "Add it to your calendar" for the Zoom event emails (MasterClass, Incubator, Founder's Half Hour).
// The Google link holds everything itself. The Apple and Outlook link opens /api/event-calendar, which
// builds the calendar file from a signed token, so it carries the person's own Zoom link and nothing is looked up.

export interface CalendarSession {
  event: string; // event key, used for the calendar entry's id
  title: string;
  start: string; // ISO
  minutes: number;
  joinUrl: string | null;
}

const APP_URL = () => process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "https://lccommandsuite.com";
const secret = () => process.env.SEQUENCE_SECRET || process.env.CRON_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "dev";
const sign = (payload: string) => createHmac("sha256", secret()).update(`event-calendar:${payload}`).digest("base64url").slice(0, 32);

export function calendarToken(s: CalendarSession): string {
  const payload = Buffer.from(JSON.stringify([s.event, s.title, s.start, s.minutes, s.joinUrl])).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function readCalendarToken(token: string): CalendarSession | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(payload));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const [event, title, start, minutes, joinUrl] = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return { event, title, start, minutes, joinUrl };
  } catch {
    return null;
  }
}

const row = (s: CalendarSession) => ({
  // One entry per class date, so adding it twice updates the entry instead of doubling it.
  id: `${s.event}-${s.start.replace(/\D/g, "").slice(0, 12)}`,
  title: s.title,
  starts_at: s.start,
  duration_min: s.minutes,
  join_url: s.joinUrl,
  description: "This Zoom link is yours alone.",
});

export const sessionIcs = (s: CalendarSession) => icsFor(row(s));

/** What {{add_to_calendar}} becomes in an email: named links to Google Calendar and to the Apple or Outlook file. */
export function addToCalendarLine(s: CalendarSession): string {
  return `Add it to your calendar: [Google Calendar](${googleCalendarUrl(row(s))}) · [Apple or Outlook](${APP_URL()}/api/event-calendar?t=${calendarToken(s)})`;
}
