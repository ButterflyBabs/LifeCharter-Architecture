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

// ── What she can do here ────────────────────────────────────────────────────
// Everything the in-app assistant can, plus a look-up over the whole account (Babs, 2026-12-24: "access to all things
// LCCS without limit").
export const telegramPrompt = (assistant: string) =>
  `THIS CHAT IS IN TELEGRAM, not in the app. Your name here is ${assistant}. Keep replies short and easy to read on a phone: plain sentences, short lists, no tables. ` +
  `When you prepare something, Approve and Cancel buttons appear in this chat right under your reply, so say "tap Approve below"; do not send them to the approvals page. ` +
  `You can see everything in this account: when no other tool covers a question, use look_up_account_data before saying you cannot see something. If they ask to CHANGE something no tool can change, say so plainly and give the closest thing you can do.`;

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
