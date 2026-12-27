import { createServerClient } from "@/lib/supabase/server";
import { accountSender } from "@/lib/email/accountSender";
import { fmt, sendMail } from "@/lib/booking/engine";
import { EMAIL_RE, logEvent, upsertContact } from "@/lib/crm";
import { isValidTz } from "@/lib/sequences/engine";
import { brandFor } from "@/lib/portal";
import { ALIGNMENT_ARCHITECT_EMAIL } from "@/lib/authz";
import { addMeetingRegistrant } from "@/lib/zoom";
import { newRegToken, type EventRow } from "@/lib/events";
import { coachRequestTag, registeredTag, seriesGoogleUrl } from "@/lib/seriesCalendar";
import { retagContact } from "@/lib/dmPipeline";

// A series: sign up once for every upcoming date (2026-12-27, "In Command: Live from the Sacred Middle"). Each date is an
// ordinary live event tagged with the same `series`, so reminders and attendance run per date. The person gets one Zoom
// link of their own, one confirmation, and one repeating calendar entry.

type Db = ReturnType<typeof createServerClient>;
const SITE = () => process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "https://lccommandsuite.com";
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const IN_COMMAND = "in-command";
export const SERIES_NAME = "In Command: Live from the Sacred Middle";
export const SERIES_LINE = "Pause. Assess. Decide. Live executive coaching with your Alignment Architect.";
export const worksheetUrl = () => `${SITE()}/in-command/in-command-worksheet.pdf`;
export const seriesCalendarUrl = (token: string) => `${SITE()}/api/in-command/calendar?t=${token}`;
export const seriesStopUrl = (token: string) => `${SITE()}/api/in-command/stop?t=${token}`;
export const PERMISSION =
  "I understand this session is recorded. If I am coached live, AmiLynne may share the recording, using my first name only. I will leave company names and anything private out. This is executive coaching, not therapy, legal or financial advice.";

export const meetingIdOf = (url: string | null) => url?.match(/zoom\.us\/j\/(\d{9,11})/)?.[1] ?? null;

/** The sessions of a series that haven't finished yet, soonest first. */
export async function upcomingSessions(db: Db, series: string, now: number = Date.now()): Promise<EventRow[]> {
  const { data } = await db.from("events").select("*").eq("series", series).eq("status", "published").gte("starts_at", new Date(now - 6 * 3_600_000).toISOString()).order("starts_at");
  return ((data ?? []) as EventRow[]).filter((e) => e.starts_at && Date.parse(e.starts_at) + e.duration_min * 60_000 > now);
}

export interface Volunteer {
  decision: string;
  tried: string;
  nextStep: string;
  permission: boolean;
}

export async function registerSeries(
  db: Db,
  series: string,
  input: { email: string; firstName: string; lastName?: string; timezone?: string | null; volunteer?: Volunteer | null },
): Promise<{ ok: true; token: string; already: boolean } | { ok: false; error: string }> {
  const email = input.email.trim().toLowerCase();
  const firstName = input.firstName.trim().slice(0, 80);
  const lastName = (input.lastName || "").trim().slice(0, 80);
  if (!firstName) return { ok: false, error: "Please enter your first name." };
  if (!EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address." };
  const v = input.volunteer?.decision.trim() ? input.volunteer : null;
  if (v && !v.permission) return { ok: false, error: "To be coached live, please tick the permission box." };

  const sessions = await upcomingSessions(db, series);
  const first = sessions[0];
  if (!first) return { ok: false, error: "Registration isn't open." };
  const meeting = meetingIdOf(first.join_url);
  if (!meeting) return { ok: false, error: "Registration isn't open." };

  const { data: haveRows } = await db.from("event_registrations").select("event_id, token, join_url").eq("email", email).in("event_id", sessions.map((s) => s.id));
  const have = (haveRows ?? []) as { event_id: string; token: string; join_url: string | null }[];
  let joinUrl = have.find((r) => r.join_url)?.join_url ?? "";
  if (!joinUrl) {
    try {
      joinUrl = (await addMeetingRegistrant(meeting, { email, firstName, lastName })).joinUrl;
    } catch (x) {
      console.error("series zoom registrant:", x instanceof Error ? x.message : x);
    }
    if (!joinUrl) return { ok: false, error: "We couldn't make your Zoom link just now. Please try again in a few minutes." };
  }

  const tz = input.timezone && isValidTz(input.timezone) ? input.timezone : first.timezone;
  const contact = await upsertContact({ masterPlanId: first.master_plan_id, email, firstName, lastName: lastName || null, timezone: tz, source: `event:${series}`, tags: [registeredTag(series), ...first.tags] }, db).catch(() => null);
  const got = new Set(have.map((r) => r.event_id));
  const fresh = sessions.filter((s) => !got.has(s.id)).map((s) => ({ event_id: s.id, master_plan_id: s.master_plan_id, contact_id: contact?.id ?? null, email, first_name: firstName, timezone: tz, token: newRegToken(), join_url: joinUrl }));
  if (fresh.length) {
    const { error } = await db.from("event_registrations").upsert(fresh, { onConflict: "event_id,email", ignoreDuplicates: true });
    if (error) {
      console.error("series sign-up:", error.message);
      return { ok: false, error: "That didn't save. Please try again." };
    }
  }
  const { data: mine } = await db.from("event_registrations").select("id, token").eq("event_id", first.id).eq("email", email).maybeSingle();
  if (!mine) return { ok: false, error: "That didn't save. Please try again." };
  const already = have.length > 0;
  if (contact && !already) await logEvent(first.master_plan_id, contact.id, "form", `Registered for ${SERIES_NAME}`, { series }, db).catch(() => {});

  // Sent again on a repeat sign-up too: that is how someone gets a lost link back.
  await sendSeriesConfirmation(db, first, { email, firstName, timezone: tz, token: mine.token as string, joinUrl }).catch((x) => console.error("series confirmation:", x));

  if (v) {
    const answers = { coachMe: { decision: v.decision.trim().slice(0, 1500), tried: v.tried.trim().slice(0, 1500), nextStep: v.nextStep.trim().slice(0, 1500), permission: PERMISSION, at: new Date().toISOString() } };
    await db.from("event_registrations").update({ answers }).eq("id", mine.id);
    if (contact) await retagContact(db, first.master_plan_id, contact.id, [coachRequestTag(series)], []).catch(() => {});
    if (contact) await logEvent(first.master_plan_id, contact.id, "form", `Asked to be coached live at ${SERIES_NAME}`, answers.coachMe, db).catch(() => {});
    await tellOwner(db, first, { email, firstName, lastName }, answers.coachMe).catch((x) => console.error("series volunteer note:", x));
  }
  return { ok: true, token: mine.token as string, already };
}

async function sendSeriesConfirmation(db: Db, e: EventRow, r: { email: string; firstName: string; timezone: string; token: string; joinUrl: string }) {
  const [who, brand] = await Promise.all([accountSender(e.master_plan_id, { marketing: false }, db), brandFor(db, e.master_plan_id)]);
  const google = seriesGoogleUrl({ title: SERIES_NAME, startsAt: e.starts_at!, durationMin: e.duration_min, joinUrl: r.joinUrl, details: `${SERIES_LINE}\n\nWorksheet: ${worksheetUrl()}` });
  await sendMail(who, {
    to: r.email, fromName: e.host_name || brand.name,
    subject: "Your seat is saved. Bring the decision.",
    heading: `You're in, ${r.firstName}`,
    lines: [
      "Pick the decision you keep circling, and write it down before we meet.",
      `<strong>${esc(SERIES_NAME)}</strong><br>${esc(SERIES_LINE)}`,
      `Second and fourth Thursdays. Your first session is ${esc(fmt(e.starts_at!, r.timezone))}.`,
      `Your personal join link, the same every time: <a href="${r.joinUrl}">${esc(r.joinUrl)}</a>`,
      `Add every session to your calendar: <a href="${google}">Google Calendar</a> · <a href="${seriesCalendarUrl(r.token)}">Apple or Outlook</a>`,
      `What to bring: <a href="${worksheetUrl()}">the Command Worksheet</a> and one real decision.`,
      "Go true. Not the whole future. Just the next honest step.",
      "Head up - Wings out<br>Babs 🦋",
      `<span style="font-size:12px;color:#7a8592">We'll remind you the day before and an hour before each session. <a href="${seriesStopUrl(r.token)}">Stop these reminders</a></span>`,
    ],
    button: { label: "Get the worksheet", url: worksheetUrl() },
  });
}

async function tellOwner(db: Db, e: EventRow, p: { email: string; firstName: string; lastName: string }, a: { decision: string; tried: string; nextStep: string }) {
  const who = await accountSender(e.master_plan_id, { marketing: false }, db);
  const name = `${p.firstName} ${p.lastName}`.trim();
  await sendMail(who, {
    to: ALIGNMENT_ARCHITECT_EMAIL, replyTo: p.email, fromName: "LifeCharter Command Suite",
    subject: `Wants to be coached live: ${name}`,
    heading: `${name} would like to be coached`,
    lines: [
      `${esc(p.email)}`,
      `<strong>What decision do you keep circling?</strong><br>${esc(a.decision).replace(/\n/g, "<br>")}`,
      `<strong>What have you already tried?</strong><br>${esc(a.tried || "(left blank)").replace(/\n/g, "<br>")}`,
      `<strong>What would a good next step look like?</strong><br>${esc(a.nextStep || "(left blank)").replace(/\n/g, "<br>")}`,
      "They ticked the recording permission.",
    ],
  });
}
