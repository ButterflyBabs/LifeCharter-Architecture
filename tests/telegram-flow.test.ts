import { test } from "node:test";
import assert from "node:assert/strict";
import OpenAI from "openai";

// A rehearsal of the whole Telegram path with a pretend Telegram, database and AI (nothing real is contacted).
process.env.AUTH_ENABLED = "true";
process.env.SUPER_ADMIN_EMAILS = "amilynne@amilynnecarroll.com";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://db.test";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
process.env.SUPABASE_SERVICE_ROLE_KEY = "service";
process.env.TELEGRAM_BOT_TOKEN = "123:test";
process.env.NEXT_PUBLIC_APP_URL = "https://suite.test";

const PLAN = "22222222-2222-4222-8222-222222222222";
const USER = "11111111-1111-4111-8111-111111111111";
const BABS = 777;
type Row = Record<string, unknown>;
const db: Record<string, Row[]> = {
  profiles: [{ id: USER, email: "amilynne@amilynnecarroll.com", timezone: "America/Denver", assistant_name: "Mariposa" }],
  client_master_plans: [{ id: PLAN, user_id: USER, client_name: "Primary", client_email: "amilynne@amilynnecarroll.com" }],
  assistant_messages: [{ master_plan_id: PLAN, source: "mariposa", role: "user", content: "IN-APP SECRET", archive_id: null, created_at: new Date().toISOString() }],
};
const sent: { method: string; body: Row }[] = [];
const prompts: string[] = [];
let ai: Row = { content: "ok" };

const reply = (d: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(d), { status, headers: { "Content-Type": "application/json", "Content-Range": "0-0/0" } });
const matches = (r: Row, q: URLSearchParams) =>
  Array.from(q.entries()).every(([k, v]) => {
    if (["select", "order", "limit", "offset", "on_conflict", "columns"].includes(k)) return true;
    const cur = r[k] ?? null;
    if (v.startsWith("eq.")) return String(cur) === v.slice(3);
    if (v.startsWith("gt.") || v.startsWith("gte.")) return cur !== null && String(cur) > v.slice(v.indexOf(".") + 1);
    if (v.startsWith("lt.")) return cur !== null && String(cur) < v.slice(3);
    if (v === "is.null") return cur === null;
    return true;
  });
globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
  const req = new Request(input, init);
  const url = new URL(req.url);
  if (url.host === "api.telegram.org") {
    const method = url.pathname.split("/").pop()!;
    sent.push({ method, body: await req.json() });
    return reply({ ok: true, result: method === "getMe" ? { first_name: "Eloise", username: "LCCSEloise_bot" } : true });
  }
  if (url.host !== "db.test") return reply({ error: "blocked in test" }, 500);
  if (url.pathname.endsWith("/rpc/get_account_ai_key")) return reply("sk-test");
  if (url.pathname.includes("/rpc/")) return reply(null);
  const table = url.pathname.split("/").pop()!;
  const rows = (db[table] ??= []);
  const one = (req.headers.get("accept") ?? "").includes("pgrst.object");
  const give = (d: Row[]) => (one ? (d.length === 1 ? reply(d[0]) : reply({ code: "PGRST116", details: "0 rows", message: "none" }, 406)) : reply(d));
  if (req.method === "GET") return give(rows.filter((r) => matches(r, url.searchParams)));
  if (req.method === "HEAD") return reply(null);
  if (req.method === "DELETE") { db[table] = rows.filter((r) => !matches(r, url.searchParams)); return reply(null, 204); }
  const body = await req.json();
  if (req.method === "PATCH") { const hit = rows.filter((r) => matches(r, url.searchParams)); hit.forEach((r) => Object.assign(r, body)); return give(hit); }
  const added = (Array.isArray(body) ? body : [body]).map((b: Row): Row | null => {
    if (table === "telegram_updates" && rows.some((r) => r.update_id === b.update_id)) return null;
    const conflict = url.searchParams.get("on_conflict");
    const old = conflict ? rows.find((r) => r[conflict] === b[conflict]) : undefined;
    if (old) return Object.assign(old, b);
    const row = { id: crypto.randomUUID(), ...b };
    rows.push(row);
    return row;
  });
  if (added.includes(null)) return reply({ code: "23505", message: "duplicate" }, 409);
  return give(added as Row[]);
}) as typeof fetch;

// The AI itself is pretend: it returns whatever the test sets.
const calls: Row[] = [];
Object.getPrototypeOf(new OpenAI({ apiKey: "x" }).chat.completions).create = async (p: Row) => {
  calls.push(p);
  prompts.push(JSON.stringify(p.messages));
  const m = ai;
  ai = { content: "Ready for you. Tap Approve below." };
  return { choices: [{ message: m }] };
};

const text = (from: number, t: string) => ({ update_id: 1, message: { from: { id: from }, chat: { id: from, type: "private" }, text: t } });
const tap = (from: number, data: string) => ({ callback_query: { id: "q", from: { id: from }, data, message: { message_id: 9, chat: { id: from, type: "private" } } } });
const said = () => sent.filter((s) => s.method === "sendMessage").map((s) => String(s.body.text));

test("connect, chat, approve; everyone else is turned away", async () => {
  const { claimUpdate, handleUpdate, startLink } = await import("../src/lib/telegramServer");

  // Connecting: a one-time link, stored only as a hash.
  const { url } = await startLink(PLAN, USER);
  const code = new URL(url).searchParams.get("start")!;
  assert.match(url, /^https:\/\/t\.me\/LCCSEloise_bot\?start=/);
  assert.ok(code.length <= 64 && !JSON.stringify(db.telegram_links).includes(code));
  const hook = sent.find((s) => s.method === "setWebhook")!.body;
  assert.equal(hook.url, "https://suite.test/api/telegram/webhook");
  assert.ok(hook.secret_token);

  // Before connecting, and with a wrong code, nobody gets in.
  await handleUpdate(text(BABS, "hello"));
  assert.match(said().at(-1)!, /private assistant/);
  await handleUpdate(text(666, `/start ${"x".repeat(32)}`));
  assert.match(said().at(-1)!, /expired or was already used/);

  await handleUpdate(text(BABS, `/start ${code}`));
  assert.match(said().at(-1)!, /connected/);
  await handleUpdate(text(666, `/start ${code}`)); // the same link again, from someone else
  assert.match(said().at(-1)!, /expired or was already used/);
  assert.equal(db.telegram_links[0].telegram_user_id, BABS);

  // A stranger reaches neither the assistant nor the buttons.
  await handleUpdate(text(666, "what's on my calendar?"));
  assert.match(said().at(-1)!, /private assistant/);
  assert.equal(calls.length, 0);

  // Asking for a task prepares it, and changes nothing yet.
  ai = { content: null, tool_calls: [{ id: "t1", type: "function", function: { name: "create_task", arguments: JSON.stringify({ title: "Call Sumbal" }) } }] };
  await handleUpdate(text(BABS, "add a task to call Sumbal"));
  const action = db.assistant_actions[0];
  assert.equal(action.status, "proposed");
  assert.equal(action.master_plan_id, PLAN);
  assert.equal((db.tasks ?? []).length, 0);
  const card = sent.filter((s) => s.method === "sendMessage").at(-1)!.body;
  assert.match(JSON.stringify(card.reply_markup), new RegExp(`a:${action.id}`));
  assert.match(String(card.text), /Call Sumbal/);
  assert.match(prompts[0], /Your name here is Eloise/);
  assert.ok(!prompts[0].includes("IN-APP SECRET"), "in-app chat history stays in the app");
  assert.ok(!JSON.stringify(calls[0].tools).includes('"portal_status"'));

  // A stranger tapping it does nothing. Babs tapping it creates the task, once.
  await handleUpdate(tap(666, `a:${action.id}`));
  assert.equal(action.status, "proposed");
  await handleUpdate(tap(BABS, `a:${action.id}`));
  assert.equal(action.status, "executed", String(action.error));
  assert.equal(db.tasks.length, 1);
  assert.equal(db.tasks[0].master_plan_id, PLAN);
  assert.match(said().at(-1)!, /Done/);
  await handleUpdate(tap(BABS, `a:${action.id}`));
  assert.equal(db.tasks.length, 1);

  // A blocked tool is refused even if the AI asks for it anyway, and so is a button for one.
  ai = { content: null, tool_calls: [{ id: "t2", type: "function", function: { name: "add_portal_item", arguments: "{}" } }] };
  await handleUpdate(text(BABS, "add homework for Jane"));
  assert.match(prompts.at(-1)!, /Not available here/);
  assert.equal(db.assistant_actions.length, 1);
  const portal = { id: crypto.randomUUID(), master_plan_id: PLAN, tool: "add_portal_item", status: "proposed", args: {}, preview: { title: "Homework for Jane", lines: [] }, created_at: new Date().toISOString() };
  db.assistant_actions.push(portal);
  await handleUpdate(tap(BABS, `a:${portal.id}`));
  assert.equal(portal.status, "proposed");
  await handleUpdate(text(BABS, "/waiting"));
  assert.ok(!said().some((t) => t.includes("Homework for Jane")));

  // Another account's prepared action cannot be touched.
  const other = { ...portal, id: crypto.randomUUID(), tool: "create_task", master_plan_id: crypto.randomUUID() };
  db.assistant_actions.push(other);
  await handleUpdate(tap(BABS, `a:${other.id}`));
  assert.equal(other.status, "proposed");

  // Telegram repeating itself is handled once.
  assert.equal(await claimUpdate(50), true);
  assert.equal(await claimUpdate(50), false);
});
