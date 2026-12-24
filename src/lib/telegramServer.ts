import { randomBytes } from "crypto";
import { createServerClient } from "@/lib/supabase/server";
import { ALIGNMENT_ARCHITECT_EMAIL } from "@/lib/authz";
import { runAs } from "@/lib/actingUser";
import { resolveMasterPlanId } from "@/lib/scoring/masterPlan";
import { askAssistant } from "@/lib/ai/converse";
import { decideAction, toCard, type ActionCard } from "@/lib/ai/actions/engine";
import { TELEGRAM_SOURCE, blockedInTelegram, dropApprovalLine, hashCode, readUpdate, redact, splitMessage, telegramPrompt, toTelegramHtml, webhookSecret, type Incoming } from "@/lib/telegram";

// The owner's private Telegram bot. It is the same assistant as in the app (lib/ai/converse.ts), for ONE linked
// Telegram account and ONE Command Suite account. Nothing runs without a tap on Approve.

const APP = () => (process.env.NEXT_PUBLIC_APP_URL || "https://lccommandsuite.com").replace(/\/$/, "");
export const botToken = () => (process.env.TELEGRAM_BOT_TOKEN || "").trim();
const CODE_MINUTES = 15;

interface Link {
  master_plan_id: string;
  user_id: string;
  bot_name: string;
  bot_username: string;
  telegram_user_id: number | null;
  linked_at: string | null;
}
const LINK_COLS = "master_plan_id, user_id, bot_name, bot_username, telegram_user_id, linked_at";

// Never logs the address: it contains the bot token.
async function tg<T = unknown>(method: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`https://api.telegram.org/bot${botToken()}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  }).catch(() => null);
  const d = (await res?.json().catch(() => null)) as { ok?: boolean; result?: T; description?: string } | null;
  if (!d?.ok) throw new Error(`Telegram ${method}: ${d?.description ?? "no answer"}`);
  return d.result as T;
}

// ── Settings: connect, status, disconnect ───────────────────────────────────

export async function linkFor(planId: string): Promise<Link | null> {
  const { data, error } = await createServerClient().from("telegram_links").select(LINK_COLS).eq("master_plan_id", planId).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as Link | null) ?? null;
}

/** Points the bot at the Suite and returns the one-time link that ties it to whoever opens it in Telegram. */
export async function startLink(planId: string, userId: string): Promise<{ url: string; minutes: number }> {
  const me = await tg<{ first_name: string; username: string }>("getMe", {});
  const code = randomBytes(24).toString("base64url");
  // A new link drops the old one, so only one Telegram account is ever connected.
  const { error } = await createServerClient().from("telegram_links").upsert({
    master_plan_id: planId,
    user_id: userId,
    bot_name: me.first_name,
    bot_username: me.username,
    telegram_user_id: null,
    linked_at: null,
    link_code_hash: hashCode(code),
    link_code_expires_at: new Date(Date.now() + CODE_MINUTES * 60_000).toISOString(),
  }, { onConflict: "master_plan_id" });
  if (error) throw new Error(error.message);
  await tg("setWebhook", { url: `${APP()}/api/telegram/webhook`, secret_token: webhookSecret(botToken()), allowed_updates: ["message", "callback_query"], drop_pending_updates: true });
  await tg("setMyCommands", { commands: [{ command: "waiting", description: "What is waiting for my approval" }, { command: "help", description: "What you can do here" }] }).catch(() => null);
  return { url: `https://t.me/${me.username}?start=${code}`, minutes: CODE_MINUTES };
}

export async function unlink(planId: string): Promise<void> {
  // The link goes first: even if Telegram cannot be reached, the bot stops answering.
  const { error } = await createServerClient().from("telegram_links").delete().eq("master_plan_id", planId);
  if (error) throw new Error(error.message);
  await tg("deleteWebhook", { drop_pending_updates: true }).catch((e) => console.error("telegram unlink:", e));
}

// ── Messages ────────────────────────────────────────────────────────────────

/** True the first time an update is seen. Telegram repeats one when it did not hear back. */
export async function claimUpdate(updateId: number): Promise<boolean> {
  const db = createServerClient();
  const { error } = await db.from("telegram_updates").insert({ update_id: updateId });
  if (error?.code === "23505") return false;
  if (error) throw new Error(error.message);
  await db.from("telegram_updates").delete().lt("created_at", new Date(Date.now() - 7 * 86_400_000).toISOString());
  return true;
}

type Buttons = ({ text: string; callback_data: string } | { text: string; url: string })[][];

async function say(chat: number, text: string, buttons?: Buttons) {
  const parts = splitMessage(redact(text));
  for (let i = 0; i < parts.length; i++) {
    const extra = { chat_id: chat, link_preview_options: { is_disabled: true }, ...(buttons && i === parts.length - 1 ? { reply_markup: { inline_keyboard: buttons } } : {}) };
    try {
      await tg("sendMessage", { ...extra, text: toTelegramHtml(parts[i], APP()), parse_mode: "HTML" });
    } catch {
      await tg("sendMessage", { ...extra, text: parts[i] }); // formatting Telegram would not take: send it plain
    }
  }
}

async function sayCard(chat: number, c: ActionCard) {
  const open = (c.links ?? []).slice(0, 1).map((l) => ({ text: l.label, url: APP() + l.href }));
  if (c.status === "executed") {
    await say(chat, `✅ ${c.summary || c.title}`, open.length ? [open] : undefined);
    return;
  }
  // The whole preview is sent, never shortened, so what gets approved is what was read.
  await say(chat, [`**${c.title.replace(/\*/g, "")}**`, ...c.lines].join("\n"), [
    [{ text: "✅ Approve", callback_data: `a:${c.id}` }, { text: "✖️ Cancel", callback_data: `c:${c.id}` }],
    ...(open.length ? [open] : []),
  ]);
}

const HELP = (name: string) =>
  `I'm ${name}, your Command Suite assistant. Ask me what's on your plate, or tell me what you need: a task, a reminder, an email draft, a pipeline move.\n\nWhen I prepare something, you'll see Approve and Cancel buttons. Nothing happens until you tap Approve.\n\n/waiting shows what still needs your approval.\n\nClient coaching records, bank details and team access stay inside the app.`;

async function connect(from: number, code: string) {
  const db = createServerClient();
  const now = new Date().toISOString();
  // One step, so a code can only ever be used once.
  const { data, error } = await db.from("telegram_links")
    .update({ telegram_user_id: from, linked_at: now, link_code_hash: null, link_code_expires_at: null })
    .eq("link_code_hash", hashCode(code)).gt("link_code_expires_at", now).select(LINK_COLS).maybeSingle();
  if (error) console.error("telegram connect:", error.message);
  if (!data) return say(from, "That link has expired or was already used. Open Settings, then Integrations in the Command Suite and press Connect Telegram for a new one.");
  return say(from, `You're connected.\n\n${HELP((data as Link).bot_name)}`);
}

async function answer(link: Link, from: number, text: string) {
  const typing = () => tg("sendChatAction", { chat_id: from, action: "typing" }).catch(() => null);
  void typing();
  const timer = setInterval(typing, 4500);
  try {
    const out = await askAssistant({
      message: text, shown: text,
      channel: { source: TELEGRAM_SOURCE, name: link.bot_name, prompt: telegramPrompt(link.bot_name), blocks: blockedInTelegram },
    });
    const cards = out.actions ?? [];
    const reply = dropApprovalLine(out.reply ?? "");
    if (reply) await say(from, reply);
    for (const c of cards) await sayCard(from, c);
    if (!reply && !cards.length) await say(from, "I didn't get to an answer that time. Please ask again.");
  } finally {
    clearInterval(timer);
  }
}

async function waiting(planId: string, from: number) {
  const { data } = await createServerClient().from("assistant_actions").select("*").eq("master_plan_id", planId).eq("status", "proposed").order("created_at", { ascending: false }).limit(30);
  const all = ((data ?? []) as Record<string, unknown>[]).map(toCard);
  const here = all.filter((c) => !blockedInTelegram(c.tool)).slice(0, 5);
  const more = all.length - here.length;
  if (!all.length) return say(from, "Nothing is waiting for your approval.");
  for (const c of here) await sayCard(from, c);
  if (more) await say(from, `${more} more ${more === 1 ? "is" : "are"} waiting in the app: [Waiting for your approval](/assistant-approvals)`);
}

async function decide(planId: string, b: Extract<Incoming, { kind: "button" }>) {
  await tg("answerCallbackQuery", { callback_query_id: b.callbackId }).catch(() => null); // stops the button's spinner
  const { data: row } = await createServerClient().from("assistant_actions").select("tool").eq("id", b.actionId).eq("master_plan_id", planId).maybeSingle();
  if (!row || blockedInTelegram(row.tool as string)) return say(b.from, "That one can only be handled in the app: [Waiting for your approval](/assistant-approvals)");
  const out = await decideAction(b.actionId, b.decision, planId, TELEGRAM_SOURCE);
  // Handled either way: take the buttons off so it cannot be tapped again.
  if (b.messageId) await tg("editMessageReplyMarkup", { chat_id: b.from, message_id: b.messageId, reply_markup: { inline_keyboard: [] } }).catch(() => null);
  if (!out.ok) return say(b.from, out.error);
  const c = out.card;
  if (c.status === "failed") return say(b.from, `⚠️ That didn't work: ${c.error || c.title}`);
  if (c.status === "cancelled") return say(b.from, `Cancelled: ${c.title}. Nothing was changed.`);
  if (c.status === "undone") return say(b.from, `Undone: ${c.summary || c.title}`);
  return say(b.from, `✅ Done: ${c.summary || c.title}`, c.canUndo ? [[{ text: "↩️ Undo", callback_data: `u:${c.id}` }]] : undefined);
}

/** Handles one update. The caller has already checked Telegram's secret header. */
export async function handleUpdate(update: unknown): Promise<void> {
  const inc = readUpdate(update);
  if (!inc) return;
  const code = inc.kind === "text" ? /^\/start\s+([\w-]{20,64})$/.exec(inc.text)?.[1] : undefined;
  if (code) return connect(inc.from, code);

  const db = createServerClient();
  const { data: link } = await db.from("telegram_links").select(LINK_COLS).eq("telegram_user_id", inc.from).maybeSingle();
  if (!link) {
    if (inc.kind === "text") await say(inc.from, "This is a private assistant, so I can't chat here.");
    return;
  }
  const l = link as Link;
  const { data: p } = await db.from("profiles").select("id, email, timezone").eq("id", l.user_id).maybeSingle();
  if (String(p?.email ?? "").toLowerCase() !== ALIGNMENT_ARCHITECT_EMAIL) return;

  await runAs({ id: l.user_id, email: p!.email as string, timeZone: (p!.timezone as string | null) || "America/Denver" }, async () => {
    try {
      if ((await resolveMasterPlanId()) !== l.master_plan_id) return; // never any account but the linked one
      if (inc.kind === "button") return await decide(l.master_plan_id, inc);
      if (inc.kind === "other") return await say(inc.from, "I can only read typed messages for now. The microphone on your phone's keyboard will type what you say.");
      if (/^\/(start|help)\b/.test(inc.text)) return await say(inc.from, HELP(l.bot_name));
      if (/^\/waiting\b/.test(inc.text)) return await waiting(l.master_plan_id, inc.from);
      return await answer(l, inc.from, inc.text);
    } catch (e) {
      console.error("telegram:", e instanceof Error ? e.message : e);
      await say(inc.from, "Something went wrong on my side. If you had just tapped a button, check the app before trying again: [Waiting for your approval](/assistant-approvals)").catch(() => null);
    }
  });
}
