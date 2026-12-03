// Weekday tasks the Suite hands to a team member by itself, and the end-of-day check on them (Babs, 2026-10-21):
// Sumbal's "work the Outreach pipelines" task is added to her Tasks every weekday morning, and if it is not checked
// off by 6:00 PM Mountain, Babs gets a bell notification and an email with the DM counts for the day.
// Pure helpers live here so they can be tested; the cron is src/app/api/cron/team-daily-tasks/route.ts.

export const TEAM_TZ = "America/Denver";

/** Local hour (Mountain) the member's "your tasks today" email and in-app reminder go out. */
export const DIGEST_HOUR = 8;

export interface TeamDailyTask {
  key: string;
  memberEmail: string;
  /** Local hour (Mountain) the task is added. */
  createHour: number;
  /** Local hour (Mountain) it is due and checked. */
  dueHour: number;
  title: (niceDay: string, day: string) => string;
  description: (day: string) => string;
  /** Switched off: no task, no email, no evening check. */
  paused?: boolean;
}

export const OUTREACH_SOP_URL = "https://claude.ai/artifact/MsCsWMtkGEBrMHkVgDy6CC";

/** LinkedIn only until this day (Babs, 2026-10-21: get LinkedIn solid this week, add Facebook the next). */
export const FACEBOOK_STARTS = "2026-10-26";

export const withFacebook = (day: string) => day >= FACEBOOK_STARTS;

function outreachTitle(niceDay: string, day: string) {
  return withFacebook(day)
    ? `Work the Outreach pipelines: DM, LinkedIn, Facebook (${niceDay})`
    : `Work the Outreach pipeline: LinkedIn (${niceDay})`;
}

function outreachDescription(day: string) {
  const fb = withFacebook(day);
  return [
    fb
      ? "Work AmiLynne's DM Outreach pipeline today (LinkedIn and Facebook; not Cold Email). Full steps: the DM Outreach SOP, Part 8 (daily routine)."
      : "Work AmiLynne's DM Outreach pipeline today: LinkedIn only this week (Facebook starts Monday, October 26; not Cold Email). Full steps: the DM Outreach SOP, Part 8 (daily routine).",
    "",
    fb
      ? "1. Text AmiLynne BEFORE you sign in to LinkedIn or Facebook if you are not already signed in."
      : "1. Text AmiLynne BEFORE you sign in to LinkedIn if you are not already signed in.",
    fb
      ? "2. Replies first: LinkedIn messages and accepted connections, Facebook Messenger and Message requests, the LifeCharter Community Page inbox. Log and move each card."
      : "2. Replies first: LinkedIn messages and accepted connections. For anyone who accepted, move the card to Connected: send the invite and send LinkedIn 2 · Invite. Log and move each card.",
    "3. Follow-ups due: open the MasterClass Pipeline, use the follow-ups-due notice, send the follow-up, then reset each card's Follow up on date.",
    "4. New LinkedIn people: 25 connection requests with a note (LinkedIn 1 · New connection opener). Press 'I sent it' after every one.",
    ...(fb ? ["5. Facebook: import about 25 people with the note 'FB import DATE'. Message only people from an import AmiLynne has cleared."] : []),
    "",
    fb
      ? "Tracking check before you finish: every message you sent is logged with 'I sent it'. The counters at the top of the pipeline page show today's new DMs and follow-up DMs for LinkedIn and Facebook. Every card you touched is in the right column with a true follow-up date."
      : "Tracking check before you finish: every message you sent is logged with 'I sent it'. The LinkedIn counter at the top of the pipeline page shows today's new DMs and follow-up DMs. Every card you touched is in the right column with a true follow-up date.",
    "",
    fb
      ? "Report to AmiLynne: 'Today: LinkedIn __ new, Facebook __ imported, __ cleared Facebook messaged. Follow-ups sent __. Replies __. Accepted __. Invited __. Needs you: ... Problems: ... Feedback: ...'"
      : "Report to AmiLynne: 'Today: LinkedIn __ new. Follow-ups sent __. Replies __. Accepted __. Invited __. Needs you: ... Problems: ... Feedback: ...'",
    "",
    "Check this task complete when all of that is done. If it is not checked complete by 6:00 PM Mountain, AmiLynne is notified.",
    `SOP: ${OUTREACH_SOP_URL}`,
  ].join("\n");
}

export const TEAM_DAILY_TASKS: TeamDailyTask[] = [
  {
    key: "outreach-daily",
    // Paused 2026-12-03: Babs is running everything herself for now. Remove this line to switch it back on.
    paused: true,
    memberEmail: "sumbal@amilynnecarroll.com",
    createHour: 7,
    dueHour: 18,
    title: outreachTitle,
    description: outreachDescription,
  },
];

/** Mountain-time parts of an instant: calendar day, weekday (0 = Sunday) and hour (0-23). */
export function mountainParts(now: Date): { day: string; weekday: number; hour: number } {
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: TEAM_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: TEAM_TZ, hour: "numeric", hourCycle: "h23" }).format(now));
  const wd = new Intl.DateTimeFormat("en-US", { timeZone: TEAM_TZ, weekday: "short" }).format(now);
  return { day, weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(wd), hour };
}

export const isWeekday = (weekday: number) => weekday >= 1 && weekday <= 5;

export const niceDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

export interface DmCount {
  newDms: number;
  followUps: number;
}

/** New and follow-up DMs sent, per platform, from the dm_sends rows of the day. */
export function tallyDms(rows: { platform: string | null; kind: string | null }[]): Record<string, DmCount> {
  const out: Record<string, DmCount> = {};
  for (const r of rows) {
    const p = r.platform || "Other";
    out[p] = out[p] ?? { newDms: 0, followUps: 0 };
    if (r.kind === "follow_up") out[p].followUps++;
    else out[p].newDms++;
  }
  return out;
}

const PLATFORM_NAME: Record<string, string> = { LI: "LinkedIn", FB: "Facebook", IG: "Instagram", WA: "WhatsApp", Email: "Email", DM: "DM" };

/** Plain-words line for the reminder: "LinkedIn 12 new, 4 follow-up. Facebook 0 new, 0 follow-up." */
export function countsLine(t: Record<string, DmCount>): string {
  const keys = Array.from(new Set(["LI", "FB", ...Object.keys(t)]));
  return keys.map((k) => `${PLATFORM_NAME[k] ?? k} ${t[k]?.newDms ?? 0} new, ${t[k]?.followUps ?? 0} follow-up`).join(". ") + ".";
}

export interface DigestTask {
  id: number;
  title: string;
  /** Due day in Mountain time (YYYY-MM-DD), or null when the task has no date. */
  day: string | null;
  time: string | null;
  today: boolean;
}

/** Sort a member's open tasks into overdue, due today (including ones set for today), and the next three days. */
export function groupDigest(tasks: DigestTask[], today: string): { overdue: DigestTask[]; dueToday: DigestTask[]; soon: DigestTask[] } {
  const horizon = new Date(`${today}T12:00:00Z`);
  horizon.setUTCDate(horizon.getUTCDate() + 3);
  const last = horizon.toISOString().slice(0, 10);
  const byDay = (a: DigestTask, b: DigestTask) => (a.day ?? "9999").localeCompare(b.day ?? "9999") || a.title.localeCompare(b.title);
  const overdue = tasks.filter((t) => t.day && t.day < today).sort(byDay);
  const dueToday = tasks.filter((t) => (t.day === today) || (!t.day && t.today) || (t.day && t.day > today && t.today)).sort(byDay);
  const soon = tasks.filter((t) => t.day && t.day > today && t.day <= last && !t.today).sort(byDay);
  return { overdue, dueToday, soon };
}
