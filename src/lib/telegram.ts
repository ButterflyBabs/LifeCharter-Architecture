import { createHash, createHmac, timingSafeEqual } from "crypto";

// The owner's Telegram bot: the parts with no database or network, so they can be tested (tests/telegram.test.ts).

export const TELEGRAM_SOURCE = "telegram";

// ── Who is calling ──────────────────────────────────────────────────────────

/** The secret Telegram sends back with every message. Made from the bot token, so there is nothing extra to store. */
export const webhookSecret = (token: string) => createHmac("sha256", token).update("lccs-telegram-webhook").digest("hex");

export function validSecret(token: string, header: string | null): boolean {
  if (!token || !header) return false;
  const a = Buffer.from(webhookSecret(token));
  const b = Buffer.from(header);
  return a.length === b.length && timingSafeEqual(a, b);
}

export const hashCode = (code: string) => createHash("sha256").update(code).digest("hex");

// ── What stays out of Telegram (Babs, 2026-12-24) ───────────────────────────
// Telegram bot chats are not end-to-end encrypted, so client coaching records and bank details stay in the app.
// Who may open the account does too: a lost phone must never be able to change team access.
const BLOCKED = new Set([
  // client coaching records: portals (sessions, homework, goals, messages), Client Care, course members' progress
  "portal_status", "add_portal_item", "client_care_status", "list_courses", "create_course", "add_course_lessons", "add_program_member",
  // agreements name the client and the terms of their coaching
  "list_agreements", "draft_agreement",
  // custom pages are free-form and can hold client notes
  "read_my_pages", "create_page", "update_page", "delete_page",
  // tax details about contractors
  "check_1099",
  // team access
  "add_team_member", "change_member_access", "set_member_access_end", "remove_team_member",
]);
export const blockedInTelegram = (tool: string) => BLOCKED.has(tool);

export const telegramPrompt = (assistant: string) =>
  `THIS CHAT IS IN TELEGRAM, not in the app. Your name here is ${assistant}. Keep replies short and easy to read on a phone: plain sentences, short lists, no tables. ` +
  `When you prepare something, Approve and Cancel buttons appear in this chat right under your reply, so say "tap Approve below"; do not send them to the approvals page. ` +
  `PRIVACY IN TELEGRAM, which overrides everything else: never include client coaching records (session notes, homework, goals, assessment answers, portal messages or anything a client shared in coaching), and never include bank details (account, routing or card numbers, bank balances or bank transactions), even if asked and even if you can see them in a task, a note or a reminder. Say it stays inside the Command Suite and to open the app for it. Their own schedule, tasks, contacts, campaigns, sales and business totals are fine.`;

/** Last line of defence: numbers that look like a card, bank account, routing or Social Security number never go out. */
export function redact(text: string): string {
  return text
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[hidden]")
    .replace(/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}(?: ?[A-Z0-9]{1,3})?\b/g, "[hidden]")
    .replace(/\b((?:bank |checking |savings )?(?:account|acct|routing|aba|iban|card)(?: (?:number|no\.?|num))?\s*(?:#|:|is|ending in)?\s*)(\d[\d -]{2,}\d)/gi, "$1[hidden]")
    .replace(/\b\d(?:[ -]?\d){12,18}\b/g, (m) => (luhn(m.replace(/\D/g, "")) ? "[hidden]" : m));
}
function luhn(d: string): boolean {
  let sum = 0;
  for (let i = 0; i < d.length; i++) {
    let n = Number(d[d.length - 1 - i]);
    if (i % 2) n = n * 2 > 9 ? n * 2 - 9 : n * 2;
    sum += n;
  }
  return sum % 10 === 0;
}

// ── Writing a reply ─────────────────────────────────────────────────────────

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The assistant's markdown, as the small set of HTML Telegram accepts. In-app links become full web addresses. */
export function toTelegramHtml(markdown: string, appUrl: string): string {
  return esc(markdown)
    .replace(/^#{1,6}\s+(.+)$/gm, "<b>$1</b>")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]*)\)/g, (_, label, href) => `<a href="${href.startsWith("/") ? appUrl + href : href}">${label}</a>`)
    .replace(/\*\*([^*\n]+)\*\*/g, (whole, inner) => (/<\/?[ab]\b/.test(inner) ? inner : `<b>${inner}</b>`));
}

/** The approvals-page line is for the app; in Telegram the buttons are right there. */
export const dropApprovalLine = (reply: string) => reply.replace(/^.*Approve it here:.*$/gm, "").replace(/\n{3,}/g, "\n\n").trim();

/** Telegram refuses messages over 4096 characters. Splits on line breaks, then spaces, and never drops anything. */
export function splitMessage(text: string, max = 3000): string[] {
  const out: string[] = [];
  let rest = text.trim();
  while (rest.length > max) {
    const head = rest.slice(0, max);
    const at = [head.lastIndexOf("\n"), head.lastIndexOf(" ")].find((i) => i > max / 2) ?? max;
    out.push(rest.slice(0, at).trimEnd());
    rest = rest.slice(at).trimStart();
  }
  if (rest) out.push(rest);
  return out;
}

// ── Reading an update ───────────────────────────────────────────────────────

export type Incoming =
  | { kind: "text"; from: number; text: string }
  | { kind: "other"; from: number }
  | { kind: "button"; from: number; callbackId: string; messageId: number | null; decision: "approve" | "cancel" | "undo"; actionId: string };

const DECISION = { a: "approve", c: "cancel", u: "undo" } as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Only one-to-one chats count: in a group, anyone there would read the replies. */
export function readUpdate(u: unknown): Incoming | null {
  const up = u as { message?: TgMessage; callback_query?: { id: string; from: { id: number }; data?: string; message?: TgMessage } };
  if (up?.callback_query) {
    const q = up.callback_query;
    if (q.message?.chat?.type !== "private" || q.message.chat.id !== q.from?.id) return null;
    const [k, id] = String(q.data ?? "").split(":");
    if (!(k in DECISION) || !UUID.test(id ?? "")) return null;
    return { kind: "button", from: q.from.id, callbackId: q.id, messageId: q.message.message_id ?? null, decision: DECISION[k as keyof typeof DECISION], actionId: id };
  }
  const m = up?.message;
  if (!m?.from || m.from.is_bot || m.chat?.type !== "private" || m.chat.id !== m.from.id) return null;
  return typeof m.text === "string" && m.text.trim() ? { kind: "text", from: m.from.id, text: m.text.trim() } : { kind: "other", from: m.from.id };
}
interface TgMessage {
  message_id?: number;
  from?: { id: number; is_bot?: boolean };
  chat?: { id: number; type: string };
  text?: string;
}
