// Cold email sent from connected Google mailboxes inside the Suite (never Resend). This file is the rules, with no database or network:
// the three-step series, the daily ramp, the send window, who is due next, how a reply or a bounce is told apart, and the footer.

// One wording of an email. A step with variants sends a different wording to different people (an A/B test); each person keeps the
// same letter (A, B, C...) for every email in the series. A step with no variants sends its own subject and body to everyone.
export interface ColdVariant {
  key: string;
  subject: string;
  body: string;
}

export interface ColdStep {
  day: number; // days after Email 1 (0 for the first)
  subject: string;
  body: string;
  variants?: ColdVariant[]; // subject and body above stay as the fallback (and what the editor shows)
  // The last day (YYYY-MM-DD, in the series' time zone) this email may go out, for a series that points at a dated event.
  // A follow-up whose normal gap would land after that day goes sooner (never closer than MIN_GAP_DAYS to the one before);
  // if even that is too late it is skipped, and nothing goes out for it after the day.
  by?: string;
  // Words that stop being true after a day (YYYY-MM-DD, in the series' time zone), such as ", starting January 6". They are taken out after it.
  expires?: { text: string; after: string };
  // In a later round, the wording of this email for people no earlier email reached. Only cards tagged FIRST_TIME_TAG get it.
  firstTime?: { subject: string; body: string };
}

export const FIRST_TIME_TAG = "first-time";

// Who takes part in a later round: people the round before reached, and people tagged as first-timers when there is wording for them.
export function roundAudience(round: number, reachedBefore: boolean, tags: string[] | null | undefined, steps: ColdStep[]): "series" | "first-time" | null {
  if (round <= 1 || reachedBefore) return "series";
  return steps[0]?.firstTime && (tags ?? []).includes(FIRST_TIME_TAG) ? "first-time" : null;
}

// A series with a start time sends nothing before it.
export function beforeStart(startAt: string | null | undefined, now: Date): boolean {
  return Boolean(startAt) && now.getTime() < new Date(startAt as string).getTime();
}

export function dropExpired(text: string, step: ColdStep, todayYmd: string): string {
  return step.expires?.text && todayYmd > step.expires.after ? text.split(step.expires.text).join("") : text;
}

export const MIN_GAP_DAYS = 2;

export const DEFAULT_STEPS: ColdStep[] = [
  {
    day: 0,
    subject: "{{first_name}}, a quick question",
    body: `Hi {{first_name}},

I'm AmiLynne Carroll. I help founders and coaches get their business out of a dozen tabs and one tired mind. I'm writing because of your work{{at_company}}, and I have one question.

What is the one thing in your business that still runs through you and nobody else?

I ask because I teach a free, live, 60-minute session called From Hustle to Command. In it you map exactly that: where your business leans on you most, and a seven-day plan to start changing it. You build it in the room, on one of your own real business issues. The next one is this Wednesday at noon Mountain, and everyone who joins live gets a free 2027 digital planner for founders.

If that sounds useful, you can save a seat here: {{personal_link}}

If I have reached you at a bad time or this is not for you, reply "no thanks" and I will not write again.

Head up - Wings out,

AmiLynne "Babs" Carroll
Alignment Architect, LifeCharter Command Suite`,
  },
  {
    day: 4,
    subject: "The pattern I hear most from founders",
    body: `Hi {{first_name}},

One short follow-up, then I will leave you be.

The pattern I hear most from founders and coaches is that the business is moving, but every decision, follow-up and detail still lands on one person. In the free session we name that pattern and map one real bottleneck, so you can see exactly where it gets stuck and what to do first.

The next session is this Wednesday at noon Mountain, and everyone who joins live gets a free 2027 digital planner for founders. You can save a seat here: {{personal_link}}

If this is not for you, reply "no thanks".

Head up - Wings out,

AmiLynne "Babs" Carroll
Alignment Architect, LifeCharter Command Suite`,
  },
  {
    day: 9,
    subject: "Last note from me, {{first_name}}",
    body: `Hi {{first_name}},

This is my last note. If now is not the time, that is completely fine.

Two easy ways to take a next step if you want one:

1. Join the free session, From Hustle to Command (everyone who joins live gets a free 2027 digital planner for founders): {{personal_link}}
2. If you would rather talk it through one to one, book a conversation with my colleague Marcello: {{booking_link}}

Either way, I am glad our paths crossed. Reply "no thanks" if you would rather not hear from me again.

Head up - Wings out,

AmiLynne "Babs" Carroll
Alignment Architect, LifeCharter Command Suite`,
  },
];

// What a client account starts from. Everything in [brackets] is theirs to fill in; the sender stays off until none is left.
export const STARTER_STEPS: ColdStep[] = [
  {
    day: 0,
    subject: "{{first_name}}, a quick question",
    body: `Hi {{first_name}},

I'm [your name]. I help [who you help] with [what you help them with]. I'm writing because of your work{{at_company}}, and I have one question.

[Your one question.]

If that sounds useful, you can take a look here: [your link]

If I have reached you at a bad time or this is not for you, reply "no thanks" and I will not write again.

[Your sign-off]`,
  },
  {
    day: 4,
    subject: "A short follow-up, {{first_name}}",
    body: `Hi {{first_name}},

One short follow-up, then I will leave you be.

[One useful thought for them.]

You can take a look here: [your link]

If this is not for you, reply "no thanks".

[Your sign-off]`,
  },
  {
    day: 9,
    subject: "Last note from me, {{first_name}}",
    body: `Hi {{first_name}},

This is my last note. If now is not the time, that is completely fine.

If you would like to talk it through, you can book a time here: [your link]

Reply "no thanks" if you would rather not hear from me again.

[Your sign-off]`,
  },
];

export const DEFAULT_FOOTER = "Sacred Kaleidoscope Community LLC, 5787 S Odessa St, Centennial, CO 80015";
export const BOOKING_LINK = "https://lccommandsuite.com/book/executive-consultation";

// A web address someone may save as a destination, or "" if it is not one.
export function cleanLinkUrl(v: unknown): string {
  const t = typeof v === "string" ? v.trim().slice(0, 500) : "";
  return /^https?:\/\/[^\s]+\.[^\s]+$/i.test(t) ? t : "";
}

// Why a client account's series cannot go out yet, or null when it can. Babs's own account keeps its defaults, so this is for clients.
export function coldNotReady(steps: ColdStep[], foot: string, links: { personal: string; booking: string }): string | null {
  if (!steps.length) return "Write and save your own emails first.";
  const text = steps.map((s) => `${s.subject}\n${s.body}`).join("\n");
  if (/\[[^\]\n]{2,80}\]/.test(text)) return "Fill in everything in [brackets] in your emails, then save them.";
  if (!foot.trim()) return "Add your business name and postal address in the footer, then save.";
  if (/\{\{\s*personal_link\s*\}\}/i.test(text) && !links.personal) return "Your emails use a personal link. Set where it goes under Stages & settings first.";
  if (/\{\{\s*booking_link\s*\}\}/i.test(text) && !links.booking) return "Your emails use a booking link. Add it here and save first.";
  return null;
}

export function render(text: string, vars: Record<string, string>): string {
  return text.replace(/\{\{\s*([a-z_]+)\s*\}\}/gi, (_m, k: string) => vars[k.toLowerCase()] ?? "");
}

// The letters Email 1 offers, in order, or [] when the series is not split into variants.
export function variantKeys(steps: ColdStep[]): string[] {
  return (steps[0]?.variants ?? []).map((v) => v.key).filter(Boolean);
}

// A steady, even-ish pick of one letter for a card: the same card always gets the same letter.
export function pickVariantKey(cardId: string, keys: string[]): string | null {
  if (!keys.length) return null;
  let h = 2166136261;
  for (let i = 0; i < cardId.length; i++) {
    h ^= cardId.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return keys[h % keys.length];
}

// The wording this person gets for a step. Their letter matches the variant with that letter; a step that offers fewer variants
// than Email 1 (say two for four letters) gives the letters that have no match the variants in turn, so A and C share one, B and D the other.
export function stepText(step: ColdStep, key: string | null, keys: string[]): { subject: string; body: string; key: string | null } {
  const vs = step.variants ?? [];
  if (!vs.length || !key) return { subject: step.subject, body: step.body, key: null };
  const exact = vs.find((v) => v.key === key);
  const v = exact ?? vs[Math.max(0, keys.indexOf(key)) % vs.length];
  return { subject: v.subject, body: v.body, key: exact ? key : v.key };
}

export function firstNameOf(name: string): string {
  const f = (name || "").trim().split(/\s+/)[0] || "";
  return f.replace(/[^A-Za-z\u00C0-\u024F'\u2019-]/g, "") || "there";
}

// How many emails one mailbox may send today, by how many days the series has been running. A new mailbox starts small and grows.
export function rampCap(daysRunning: number, cap: number): number {
  const step = daysRunning < 4 ? 5 : daysRunning < 8 ? 10 : daysRunning < 14 ? 20 : 30;
  return Math.max(0, Math.min(step, cap));
}

export function localParts(now: Date, tz: string): { hour: number; weekday: number; ymd: string } {
  const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hour12: false, weekday: "short", year: "numeric", month: "2-digit", day: "2-digit" });
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  const wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  return { hour: Number(p.hour) % 24, weekday: wd, ymd: `${p.year}-${p.month}-${p.day}` };
}

// A mailbox added after the series began warms up from the day it was added, so a new domain starts at the bottom of the ramp.
export function senderStart(seriesStart: string | null, addedAt: string | undefined, tz: string): string | null {
  if (!addedAt) return seriesStart;
  const added = localParts(new Date(addedAt), tz).ymd;
  return !seriesStart || added > seriesStart ? added : seriesStart;
}

export function inSendWindow(now: Date, tz: string, startHour: number, endHour: number, weekdaysOnly: boolean): boolean {
  const { hour, weekday } = localParts(now, tz);
  if (weekdaysOnly && (weekday === 0 || weekday === 6)) return false;
  return hour >= startHour && hour < endHour;
}

export function daysBetween(fromYmd: string | null, toYmd: string): number {
  if (!fromYmd) return 0;
  return Math.max(0, Math.round((Date.parse(toYmd + "T00:00:00Z") - Date.parse(fromYmd + "T00:00:00Z")) / 86400000));
}

// Which step goes to this person next, or null (finished, or not yet time). Each step waits for the gap the series sets after the one before.
// A step with a `by` day is squeezed to fit before it, or skipped when there is no room (see ColdStep.by).
export function dueStep(sent: { step: number; sentAt: Date }[], steps: ColdStep[], now: Date, tz = "America/Denver"): number | null {
  if (!steps.length) return null;
  const today = localParts(now, tz).ymd;
  if (!sent.length) return steps[0].by && today > steps[0].by ? null : 0;
  const last = sent.reduce((a, b) => (b.step > a.step ? b : a));
  for (let next = last.step + 1; next < steps.length; next++) {
    const gapDays = Math.max(1, steps[next].day - steps[last.step].day);
    let dueAt = last.sentAt.getTime() + gapDays * 86400000;
    const by = steps[next].by;
    if (by && localParts(new Date(dueAt), tz).ymd > by) {
      dueAt = last.sentAt.getTime() + Math.min(gapDays, MIN_GAP_DAYS) * 86400000;
      if (localParts(new Date(dueAt), tz).ymd > by) continue; // no room before the day: skip this one
    }
    return now.getTime() >= dueAt ? next : null;
  }
  return null;
}

export const STOP_RE = /\b(unsubscribe|remove me|take me off|stop (emailing|sending|contacting|writing)|do not (contact|email|write)|don'?t (contact|email|write)|no,? ?thanks|no,? ?thank you|no,? ?t ?hx|not interested|no interest|opt[- ]?out)\b/i;
// A reply that is, or opens with, just "Stop". Only looked for in what the person wrote, never in a subject line ("what would stop first?").
const STOP_OPENING_RE = /^\W*(please,? )?stop\b(?! by\b)/i;
const AUTO_RE = /^(automatic reply|auto[- ]?reply|autoreply|out of (the )?office|vacation)/i;
const BOUNCE_FROM_RE = /(mailer-daemon|postmaster)@/i;
const EMAIL_IN_TEXT = /[^\s<>(),;:"'[\]]+@[^\s<>(),;:"'[\]]+\.[a-z]{2,}/gi;

export type Classified = { kind: "bounce"; addresses: string[] } | { kind: "stop" } | { kind: "reply" } | { kind: "auto" };

export function classifyMessage(m: { fromEmail: string; subject: string; preview: string }, ownEmail: string): Classified {
  const own = ownEmail.toLowerCase();
  if (BOUNCE_FROM_RE.test(m.fromEmail) || /^(delivery status notification|undeliverable|mail delivery (failed|subsystem))/i.test(m.subject)) {
    const addresses = Array.from(new Set(((m.subject + " " + m.preview).match(EMAIL_IN_TEXT) ?? []).map((a) => a.toLowerCase()).filter((a) => a !== own && !BOUNCE_FROM_RE.test(a))));
    return { kind: "bounce", addresses };
  }
  if (AUTO_RE.test(m.subject.trim())) return { kind: "auto" };
  // Only what the person wrote at the top counts, not the quoted copy of our own email below it.
  const top = (m.preview || "").split(/\bOn .{5,80} wrote:|^>|-----Original|\bFrom: .{3,120}\bSent: /m)[0];
  if (STOP_RE.test(m.subject) || STOP_RE.test(top) || STOP_OPENING_RE.test(top.trim())) return { kind: "stop" };
  return { kind: "reply" };
}

// People often answer from a different address than the one we wrote to. This finds whose card a reply belongs to when the address is
// not on the board: the subject must be one we sent that person, and either the business domain or the full name must match just one card.
const FREE_MAIL = /^(gmail|googlemail|yahoo|hotmail|outlook|live|msn|icloud|me|mac|aol|proton|protonmail|comcast)\./i;
const plainName = (x: string) => x.toLowerCase().normalize("NFD").replace(/[^a-z ]/g, "").replace(/\s+/g, " ").trim();
export function replySubject(subject: string): string | null {
  const m = /^\s*(?:re|aw|sv)\s*:\s*(.+)$/i.exec(subject);
  return m ? m[1].replace(/^(?:re\s*:\s*)+/i, "").trim() : null;
}
export function businessDomain(email: string): string | null {
  const d = email.toLowerCase().split("@")[1] ?? "";
  return d && !FREE_MAIL.test(d) ? d : null;
}
export function matchOtherAddress<T extends { name: string; email: string | null }>(from: { email: string; name: string }, sentToWithSubject: T[]): T | null {
  const d = businessDomain(from.email);
  const sameDomain = d ? sentToWithSubject.filter((c) => c.email?.toLowerCase().endsWith("@" + d)) : [];
  if (sameDomain.length === 1) return sameDomain[0];
  const n = plainName(from.name);
  if (!n.includes(" ")) return null;
  const sameName = sentToWithSubject.filter((c) => plainName(c.name) === n);
  return sameName.length === 1 ? sameName[0] : null;
}

export function footer(address: string, unsubUrl: string): string {
  return `\n\n--\n${address}\nIf you would rather not hear from me, reply "no thanks" or unsubscribe here: ${unsubUrl}`;
}

export function listUnsubscribeHeaders(unsubApiUrl: string, replyTo: string): string[] {
  return [`List-Unsubscribe: <${unsubApiUrl}>, <mailto:${replyTo}?subject=unsubscribe>`, "List-Unsubscribe-Post: List-Unsubscribe=One-Click"];
}

// links is the account's own destinations; left out, it is Babs's account and her MasterClass and booking page apply.
export function varsFor(card: { name: string; notes: string | null; link_code: string | null }, nextSession: string, links?: { personal: string; booking: string }): Record<string, string> {
  let company = (card.notes ?? "").split(" · ")[0]?.trim() ?? "";
  // A solo coach listed under their own name has no company to mention: "your work at Erin Witter" reads wrong.
  if (company.toLowerCase() === card.name.trim().toLowerCase()) company = "";
  return {
    first_name: firstNameOf(card.name),
    company,
    at_company: company ? ` at ${company}` : "",
    personal_link: links ? (links.personal && card.link_code ? `https://lccommandsuite.com/m/${card.link_code}` : "") : card.link_code ? `https://lccommandsuite.com/m/${card.link_code}` : "https://lccommandsuite.com/masterclass-signup",
    next_session_date: nextSession,
    booking_link: links ? links.booking : BOOKING_LINK,
  };
}
