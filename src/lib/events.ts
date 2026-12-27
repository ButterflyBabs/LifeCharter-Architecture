import { advanceCards } from "@/lib/dmPipeline";
import { randomBytes } from "crypto";
import { createServerClient } from "@/lib/supabase/server";
import { accountSender } from "@/lib/email/accountSender";
import { fmt, sendMail } from "@/lib/booking/engine";
import { EMAIL_RE, logEvent, upsertContact } from "@/lib/crm";
import { enrolContact, isValidTz } from "@/lib/sequences/engine";
import { brandFor } from "@/lib/portal";
import { dayInTz } from "@/lib/tz";
import { toE164 } from "@/lib/sms";
import { followUpKeyFor, noShowsReliableFor } from "@/lib/eventAttendanceLogic";
import { sendSms } from "@/lib/smsServer";
import { eventConsentText, eventTextBody } from "@/lib/workshopTexts";

// Event engine for every account (task 1149). A live event (webinar, MasterClass, workshop) or a multi-day challenge:
// a public sign-up page at /e/<slug> in the account's branding, a confirmation with an add-to-calendar link, reminders
// 24 hours and 1 hour before, the join link the owner pastes, attendance, a replay email with an optional expiry and a
// reminder before it closes, and a follow-up campaign. A challenge emails each day at the send hour and unlocks it on a
// private page (/e/<slug>/c/<token>) where people tick days off. Everything sends from the account's own address.

type Db = ReturnType<typeof createServerClient>;
const SITE = () => process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "https://lccommandsuite.com";
const DAY = 86_400_000;

export interface EventRow {
  id: string; master_plan_id: string; kind: "live" | "challenge"; slug: string; title: string; subtitle: string | null; description: string | null;
  host_name: string | null; accent: string | null; starts_at: string | null; duration_min: number; timezone: string; join_url: string | null;
  days: number | null; starts_on: string | null; send_hour: number; capacity: number | null; tags: string[]; follow_up_key: string | null;
  follow_up_missed_key?: string | null; replay_attendees_only?: boolean | null;
  series?: string | null; // one sign-up covers every date (see series.ts)
  replay_url: string | null; replay_hours: number | null; replay_sent_at: string | null; status: "draft" | "published" | "ended";
}
export interface RegRow {
  id: string; event_id: string; master_plan_id: string; contact_id: string | null; email: string; first_name: string | null; timezone: string | null; token: string;
  attended: boolean | null; reminded_24h_at: string | null; reminded_1h_at: string | null; challenge_start: string | null; last_day_sent: number; replay_sent_at: string | null; replay_reminded_at: string | null;
  phone?: string | null; sms_ok?: boolean; sms_last_day?: number;
  join_url?: string | null; // their own Zoom link, for a series
}

export const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
export const newRegToken = () => randomBytes(18).toString("base64url");
export const eventUrl = (slug: string) => `${SITE()}/e/${slug}`;
export const challengeUrl = (slug: string, token: string) => `${SITE()}/e/${slug}/c/${token}`;
export const replayUrl = (slug: string, token: string) => `${SITE()}/e/${slug}/replay?r=${token}`;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Google Calendar "add event" link for a live event. */
export function googleCalendarUrl(e: Pick<EventRow, "title" | "starts_at" | "duration_min" | "join_url" | "description"> & Partial<Pick<EventRow, "days">>): string | null {
  if (!e.starts_at) return null;
  const s = new Date(e.starts_at);
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const end = new Date(s.getTime() + e.duration_min * 60_000);
  const u = new URL("https://calendar.google.com/calendar/render");
  u.searchParams.set("action", "TEMPLATE");
  u.searchParams.set("text", e.title);
  u.searchParams.set("dates", `${f(s)}/${f(end)}`);
  u.searchParams.set("details", [e.join_url ? `Join: ${e.join_url}` : "", (e.description || "").slice(0, 800)].filter(Boolean).join("\n\n"));
  if (e.join_url) u.searchParams.set("location", e.join_url);
  if (e.days) u.searchParams.set("recur", `RRULE:FREQ=DAILY;COUNT=${e.days}`);
  return u.toString();
}

/** An .ics file for Apple Calendar and Outlook. A live challenge repeats daily for its number of days. */
export function icsFor(e: Pick<EventRow, "id" | "title" | "starts_at" | "duration_min" | "join_url" | "description"> & Partial<Pick<EventRow, "days">>): string {
  const s = new Date(e.starts_at!);
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const end = new Date(s.getTime() + e.duration_min * 60_000);
  const clean = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//LifeCharter Command Suite//Events//EN", "METHOD:PUBLISH", "BEGIN:VEVENT",
    `UID:${e.id}@lccommandsuite.com`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(s)}`, `DTEND:${f(end)}`, ...(e.days ? [`RRULE:FREQ=DAILY;COUNT=${e.days}`] : []), `SUMMARY:${clean(e.title)}`,
    `DESCRIPTION:${clean([e.join_url ? `Join: ${e.join_url}` : "", e.description || ""].filter(Boolean).join("\n\n").slice(0, 1500))}`,
    ...(e.join_url ? [`LOCATION:${clean(e.join_url)}`, `URL:${e.join_url}`] : []),
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}

/** Which challenge day it is for someone (1 = the first day), in the event's time zone. 0 = not started yet. */
export function challengeDay(start: string, today: string): number {
  const d = Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${start}T12:00:00Z`)) / DAY);
  return d < 0 ? 0 : d + 1;
}
const localHour = (tz: string) => Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(new Date()));
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);

/** The day a person's challenge starts: the event's fixed start, or the day after they sign up. */
export const startFor = (e: Pick<EventRow, "starts_on" | "timezone">, signedUpISO: string) => e.starts_on || addDays(dayInTz(signedUpISO, e.timezone), 1);

async function mailer(db: Db, planId: string) {
  const [who, brand] = await Promise.all([accountSender(planId, { marketing: false }, db), brandFor(db, planId)]);
  return { who, brand };
}

/** Sign someone up (or return their existing sign-up). Sends the confirmation from the account's own address. */
export async function register(db: Db, e: EventRow, input: { email: string; firstName: string; lastName?: string; timezone?: string | null; phone?: string | null; smsOk?: boolean; cardCode?: string | null }): Promise<{ ok: true; token: string; already: boolean } | { ok: false; error: string }> {
  const email = input.email.trim().toLowerCase();
  const firstName = input.firstName.trim().slice(0, 80);
  if (!firstName) return { ok: false, error: "Please enter your first name." };
  if (!EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address." };
  if (e.status !== "published") return { ok: false, error: "Registration isn't open." };
  if (e.series) return (await import("@/lib/series")).registerSeries(db, e.series, input);
  if (e.kind === "live" && e.starts_at && Date.parse(e.starts_at) + e.duration_min * 60_000 < Date.now()) return { ok: false, error: "This event has already happened." };
  const { data: have } = await db.from("event_registrations").select("token").eq("event_id", e.id).eq("email", email).maybeSingle();
  if (have) return { ok: true, token: have.token as string, already: true };
  if (e.capacity) {
    const { count } = await db.from("event_registrations").select("id", { count: "exact", head: true }).eq("event_id", e.id);
    if ((count ?? 0) >= e.capacity) return { ok: false, error: "This event is full." };
  }
  const tz = input.timezone && isValidTz(input.timezone) ? input.timezone : e.timezone;
  // A mobile number is optional, and texts only ever go to someone who ticked the separate agreement.
  const mobile = input.smsOk ? toE164(input.phone) : null;
  const contact = await upsertContact({ masterPlanId: e.master_plan_id, email, firstName, lastName: input.lastName || null, timezone: tz, phone: mobile, source: `event:${e.slug}`, tags: [`registered-${e.slug}`, ...e.tags] }, db).catch(() => null);
  const token = newRegToken();
  const now = new Date().toISOString();
  const { error } = await db.from("event_registrations").insert({
    event_id: e.id, master_plan_id: e.master_plan_id, contact_id: contact?.id ?? null, email, first_name: firstName, timezone: tz, token,
    phone: mobile, sms_ok: Boolean(mobile),
    challenge_start: e.kind === "challenge" ? startFor(e, now) : null,
  });
  if (error) {
    const { data: again } = await db.from("event_registrations").select("token").eq("event_id", e.id).eq("email", email).maybeSingle();
    return again ? { ok: true, token: again.token as string, already: true } : { ok: false, error: "That didn't save. Please try again." };
  }
  if (contact) await logEvent(e.master_plan_id, contact.id, "form", `Registered for ${e.title}`, { event: e.slug }, db).catch(() => {});
  if (contact && mobile) await logEvent(e.master_plan_id, contact.id, "form", `Agreed to text reminders for ${e.title}`, { event: e.slug, phone: mobile, agreed: eventConsentText((await brandFor(db, e.master_plan_id).catch(() => null))?.name || "LifeCharter", e.days ?? 1) }, db).catch(() => {});
  // A workshop sign-up moves the person's outreach cards to Registered, which also stops any cold-email follow-ups to them.
  if (e.kind === "challenge") {
    // Their personal link (lccommandsuite.com/m/<code>) names the outreach card, so the right card moves even when it has no email yet.
    const code = (input.cardCode || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 24);
    const { data: viaLink } = code ? await db.from("dm_cards").select("id, contact_id, email").eq("master_plan_id", e.master_plan_id).eq("link_code", code).maybeSingle() : { data: null };
    // Tie the card to this contact (whatever email they used) so attendance can move it later.
    if (viaLink && contact) await db.from("dm_cards").update({ contact_id: (viaLink.contact_id as string | null) ?? contact.id, email: (viaLink.email as string | null) ?? email }).eq("id", viaLink.id as string);
    await advanceCards(db, e.master_plan_id, { contactId: contact?.id ?? null, email, cardId: (viaLink?.id as string | undefined) ?? null }, "registered").catch((x) => console.error("event card move:", x));
  }
  await sendConfirmation(db, e, { email, first_name: firstName, timezone: tz, token }).catch((x) => console.error("event confirmation:", x));
  return { ok: true, token, already: false };
}

async function sendConfirmation(db: Db, e: EventRow, r: { email: string; first_name: string | null; timezone: string | null; token: string }) {
  const { who, brand } = await mailer(db, e.master_plan_id);
  const from = e.host_name || brand.name;
  const tz = r.timezone || e.timezone;
  if (e.kind === "live" && e.starts_at) {
    const g = googleCalendarUrl(e);
    await sendMail(who, {
      to: r.email, fromName: from,
      subject: `You're registered: ${e.title}`,
      heading: `You're in, ${r.first_name || "friend"}!`,
      lines: [
        `<strong>${esc(e.title)}</strong>`,
        `${esc(fmt(e.starts_at, tz))}`,
        e.join_url ? `Join here when it's time: <a href="${e.join_url}">${esc(e.join_url)}</a>` : "The join link comes in your reminder emails.",
        `Add it to your calendar: ${g ? `<a href="${g}">Google Calendar</a> · ` : ""}<a href="${SITE()}/api/e/${e.slug}/ics">Apple or Outlook</a>`,
        "We'll send you a reminder the day before and an hour before we start.",
      ],
      ...(e.join_url ? { button: { label: "Save the join link", url: e.join_url } } : {}),
    });
  } else {
    const start = e.starts_on || startFor(e, new Date().toISOString());
    // A challenge taught live has a daily session: starts_at is the first one.
    const g = e.starts_at ? googleCalendarUrl({ ...e, days: e.days ?? undefined }) : null;
    await sendMail(who, {
      to: r.email, fromName: from,
      subject: `Welcome to ${e.title}`,
      heading: `Welcome, ${r.first_name || "friend"}!`,
      lines: [
        `You're signed up for <strong>${esc(e.title)}</strong>: ${e.days ?? 0} days.`,
        `Day 1 arrives by email on ${esc(new Date(`${start}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }))}. Each day also opens on your ${e.starts_at ? "workshop" : "challenge"} page, where you can tick it off.`,
        ...(e.starts_at
          ? [
              `We meet live every day, starting ${esc(fmt(e.starts_at, tz))}.`,
              e.join_url ? `Join here each day: <a href="${e.join_url}">${esc(e.join_url)}</a>` : "",
              `Add all ${e.days ?? 0} days to your calendar: <a href="${g}">Google Calendar</a> · <a href="${SITE()}/api/e/${e.slug}/ics">Apple or Outlook</a>`,
            ]
          : []),
      ],
      button: { label: e.starts_at ? "Open my workshop page" : "Open my challenge page", url: challengeUrl(e.slug, r.token) },
    });
  }
}

/** Email the replay to everyone registered (and start the follow-up campaign). Safe to press once per event. */
export async function sendReplay(db: Db, e: EventRow): Promise<number> {
  if (!e.replay_url) throw new Error("Add the replay link first.");
  const { who, brand } = await mailer(db, e.master_plan_id);
  if (!who.ok) throw new Error(who.reason || "Set up email sending first (Contacts › Email sending).");
  const { data: allRegs } = await db.from("event_registrations").select("*").eq("event_id", e.id).is("replay_sent_at", null);
  // A workshop can keep its replay for the people who showed up (replay_attendees_only): everyone else is left alone here.
  const regs = ((allRegs ?? []) as RegRow[]).filter((r) => !e.replay_attendees_only || r.attended);
  const now = new Date().toISOString();
  await db.from("events").update({ replay_sent_at: e.replay_sent_at ?? now, updated_at: now }).eq("id", e.id);
  let n = 0;
  for (const r of regs) {
    const expiry = e.replay_hours ? ` It's available for ${e.replay_hours} hours.` : "";
    await sendMail(who, {
      to: r.email, fromName: e.host_name || brand.name,
      subject: r.attended ? `The replay: ${e.title}` : `You missed it, here's the replay: ${e.title}`,
      heading: r.attended ? `Thank you for being there, ${r.first_name || "friend"}` : `We missed you, ${r.first_name || "friend"}`,
      lines: [`The replay of <strong>${esc(e.title)}</strong> is ready.${expiry}`],
      button: { label: "Watch the replay", url: replayUrl(e.slug, r.token) },
    });
    await db.from("event_registrations").update({ replay_sent_at: now }).eq("id", r.id);
    if (e.follow_up_key) await enrolContact({ masterPlanId: e.master_plan_id, sequenceKey: e.follow_up_key, email: r.email, firstName: r.first_name, source: `event:${e.slug}` }).catch(() => null);
    n++;
  }
  return n;
}

/** Is the replay still open? (null expiry = always open). */
export function replayOpen(e: Pick<EventRow, "replay_url" | "replay_hours" | "replay_sent_at">): boolean {
  if (!e.replay_url) return false;
  if (!e.replay_hours || !e.replay_sent_at) return true;
  return Date.now() < Date.parse(e.replay_sent_at) + e.replay_hours * 3_600_000;
}

// A series reminder has its own subject and first line (Babs, approved 2026-12-27: My Pages › sacred-middle-storify).
const seriesReminder = (kind: "day" | "hour", token: string) => {
  const site = SITE();
  const sheet = `${site}/in-command/in-command-worksheet.pdf`;
  const stop = `<span style="font-size:12px;color:#7a8592"><a href="${site}/api/in-command/stop?t=${token}">Stop these reminders</a></span>`;
  return kind === "day"
    ? { subject: "Tomorrow: bring the decision you keep circling", first: `Have <a href="${sheet}">your worksheet</a> beside you and one real decision in mind.`, after: [stop] }
    : { subject: "In one hour: your worksheet and one decision", first: "Take one long breath out, and join us.", after: [`<a href="${sheet}">Open your Command Worksheet</a>`, stop] };
};

/** The every-15-minutes job: reminders, challenge days, replay closing reminders, follow-ups after a challenge. */
export async function runEvents(db: Db): Promise<Record<string, number>> {
  const out = { r24: 0, r1: 0, days: 0, texts: 0, replayReminders: 0, followUps: 0 };
  const { data: events } = await db.from("events").select("*").eq("status", "published").limit(500);
  for (const e of (events ?? []) as EventRow[]) {
    try {
      const { who, brand } = await mailer(db, e.master_plan_id);
      if (!who.ok) continue;
      const from = e.host_name || brand.name;
      const { data: regs } = await db.from("event_registrations").select("*").eq("event_id", e.id).limit(5000);
      const list = (regs ?? []) as RegRow[];
      if (e.kind === "live" && e.starts_at) {
        const until = Date.parse(e.starts_at) - Date.now();
        for (const r of list) {
          const tz = r.timezone || e.timezone;
          const join = r.join_url || e.join_url;
          const day = e.series ? seriesReminder("day", r.token) : null;
          const hour = e.series ? seriesReminder("hour", r.token) : null;
          if (until > 0 && until <= 24 * 3_600_000 && until > 2 * 3_600_000 && !r.reminded_24h_at) {
            await sendMail(who, { to: r.email, fromName: from, subject: day?.subject ?? `Tomorrow: ${e.title}`, heading: `See you tomorrow, ${r.first_name || "friend"}`, lines: [...(day ? [day.first] : []), `<strong>${esc(e.title)}</strong> starts ${esc(fmt(e.starts_at, tz))}.`, join ? `Join here: <a href="${join}">${esc(join)}</a>` : "", ...(day?.after ?? [])], ...(join ? { button: { label: "Join link", url: join } } : {}) });
            await db.from("event_registrations").update({ reminded_24h_at: new Date().toISOString() }).eq("id", r.id);
            out.r24++;
          }
          if (until > 0 && until <= 75 * 60_000 && !r.reminded_1h_at) {
            await sendMail(who, { to: r.email, fromName: from, subject: hour?.subject ?? `Starting soon: ${e.title}`, heading: "We start in about an hour", lines: [...(hour ? [hour.first] : []), `<strong>${esc(e.title)}</strong> · ${esc(fmt(e.starts_at, tz, "short"))}`, join ? `Join here: <a href="${join}">${esc(join)}</a>` : "", ...(hour?.after ?? [])], ...(join ? { button: { label: "Join now", url: join } } : {}) });
            await db.from("event_registrations").update({ reminded_1h_at: new Date().toISOString() }).eq("id", r.id);
            out.r1++;
          }
        }
      }
      if (e.kind === "challenge" && e.days) {
        const today = dayInTz(new Date(), e.timezone);
        if (localHour(e.timezone) >= e.send_hour) {
          const { data: days } = await db.from("event_days").select("day, title, body, action").eq("event_id", e.id);
          const byDay = new Map(((days ?? []) as { day: number; title: string; body: string | null; action: string | null }[]).map((d) => [d.day, d]));
          let reliable: boolean | null = null;
          for (const r of list) {
            const n = challengeDay(r.challenge_start || startFor(e, new Date().toISOString()), today);
            if (n >= 1 && n <= e.days && n > r.last_day_sent) {
              const d = byDay.get(n);
              await sendMail(who, {
                to: r.email, fromName: from,
                subject: `Day ${n} of ${e.days}: ${d?.title || e.title}`,
                heading: `Day ${n}: ${d?.title || "today's step"}`,
                lines: [d?.body ? esc(d.body.slice(0, 600)).replace(/\n/g, "<br>") + (d.body.length > 600 ? "…" : "") : "", d?.action ? `<strong>Today's step:</strong> ${esc(d.action)}` : "", e.starts_at ? `<a href="${challengeUrl(e.slug, r.token)}">Open day ${n}</a>` : ""],
                button: e.starts_at && e.join_url ? { label: "Join live", url: e.join_url } : { label: `Open day ${n}`, url: challengeUrl(e.slug, r.token) },
              });
              await db.from("event_registrations").update({ last_day_sent: n }).eq("id", r.id);
              out.days++;
            }
            // A live workshop also texts, once a day, to people who agreed (and only if this account's number is approved).
            if (e.starts_at && r.sms_ok && r.phone && n >= 1 && n <= e.days && n > (r.sms_last_day ?? 0)) {
              const time = new Date(e.starts_at).toLocaleTimeString("en-US", { timeZone: r.timezone || e.timezone, hour: "numeric", minute: "2-digit", timeZoneName: "short" });
              const sent = await sendSms(db, e.master_plan_id, { to: r.phone, body: eventTextBody({ brand: brand.name, title: e.title, day: n, days: e.days, time, joinUrl: e.join_url }), kind: "reminder", contactId: r.contact_id });
              if (sent.ok || sent.code !== "cap") await db.from("event_registrations").update({ sms_last_day: n }).eq("id", r.id);
              if (sent.ok) out.texts++;
            }
            // The challenge is over: start the follow-up campaign once.
            if (n > e.days && e.follow_up_key && !r.replay_sent_at) {
              // People who showed up start the main series; people who did not start the no-show series, but only once Zoom's
              // attendance was reliable for every day (otherwise they are held, and Babs is told once).
              if (reliable === null) reliable = await noShowsReliable(db, e);
              const key = followUpKeyFor({ attended: Boolean(r.attended), followUpKey: e.follow_up_key, missedKey: e.follow_up_missed_key ?? null, noShowsReliable: reliable });
              if (key) {
                await enrolContact({ masterPlanId: e.master_plan_id, sequenceKey: key, email: r.email, firstName: r.first_name, source: `event:${e.slug}` }).catch(() => null);
                await db.from("event_registrations").update({ replay_sent_at: new Date().toISOString() }).eq("id", r.id);
                out.followUps++;
              } else await holdNoShows(db, e);
            }
          }
        }
      }
      // The replay closes soon: one reminder, about 12 hours before (registrants who got the replay).
      if (e.replay_sent_at && e.replay_hours && e.replay_url) {
        const closes = Date.parse(e.replay_sent_at) + e.replay_hours * 3_600_000;
        const left = closes - Date.now();
        if (left > 0 && left <= 12 * 3_600_000) {
          for (const r of list.filter((x) => x.replay_sent_at && !x.replay_reminded_at)) {
            await sendMail(who, { to: r.email, fromName: from, subject: `Last chance: the replay of ${e.title} closes soon`, heading: "The replay closes soon", lines: [`The replay of <strong>${esc(e.title)}</strong> comes down in about ${Math.max(1, Math.round(left / 3_600_000))} hours.`], button: { label: "Watch the replay", url: replayUrl(e.slug, r.token) } });
            await db.from("event_registrations").update({ replay_reminded_at: new Date().toISOString() }).eq("id", r.id);
            out.replayReminders++;
          }
        }
      }
    } catch (x) {
      console.error("events run:", e.slug, x instanceof Error ? x.message : x);
    }
  }
  return out;
}


// Zoom's attendance for a workshop was reliable for every day: one saved report per session (see eventAttendance.ts), each able to call no-shows.
async function noShowsReliable(db: Db, e: EventRow): Promise<boolean> {
  const { data } = await db.from("app_settings").select("value").like("key", `event-attendance:${e.id}:%`);
  return noShowsReliableFor(((data ?? []) as { value: unknown }[]).map((x) => (typeof x.value === "string" ? x.value : JSON.stringify(x.value))), e.days ?? 1);
}

// Told once per event that the no-show series is waiting because Zoom could not confirm who was absent.
async function holdNoShows(db: Db, e: EventRow) {
  const key = `event-noshow-held:${e.id}`;
  const { data: done } = await db.from("app_settings").select("key").eq("key", key).maybeSingle();
  if (done) return;
  await db.from("app_settings").upsert({ key, value: "true" });
  await db.from("reminders").insert({ master_plan_id: e.master_plan_id, title: `${e.title}: no-show series is on hold`, notes: "Zoom could not confirm who was absent for every day (some guests had no email or joined under another name), so nobody who did not show up has been sent the no-show series yet. Check the attendance notes for each day, mark anyone who did attend, and tell Claude to release the series.", remind_at: new Date().toISOString() });
}
