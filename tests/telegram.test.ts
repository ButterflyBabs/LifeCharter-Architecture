import { test } from "node:test";
import assert from "node:assert/strict";
import { dropApprovalLine, readUpdate, splitMessage, toTelegramHtml, validSecret, webhookSecret } from "../src/lib/telegram";
import { ACTION_TOOLS } from "../src/lib/ai/actions/registry";
import { ACCOUNT_AREAS, isSecretColumn, lookUpAccountData } from "../src/lib/ai/actions/accountData";
import type { ActionCtx } from "../src/lib/ai/actions/types";
import { actingUser, runAs } from "../src/lib/actingUser";

const ID = "22222222-2222-4222-8222-222222222222";
const priv = (id: number) => ({ id, type: "private" });

test("only Telegram's own secret opens the webhook", () => {
  const t = "123:abc";
  assert.match(webhookSecret(t), /^[A-Za-z0-9_-]{1,256}$/);
  assert.equal(validSecret(t, webhookSecret(t)), true);
  assert.equal(validSecret(t, webhookSecret("other")), false);
  assert.equal(validSecret(t, null), false);
  assert.equal(validSecret("", webhookSecret("")), false);
});

test("groups, bots and forged senders are ignored", () => {
  const from = { id: 7 };
  assert.deepEqual(readUpdate({ message: { from, chat: priv(7), text: " hi " } }), { kind: "text", from: 7, text: "hi" });
  assert.equal(readUpdate({ message: { from, chat: { id: -5, type: "group" }, text: "hi" } }), null);
  assert.equal(readUpdate({ message: { from: { id: 7, is_bot: true }, chat: priv(7), text: "hi" } }), null);
  assert.deepEqual(readUpdate({ message: { from, chat: priv(7) } }), { kind: "other", from: 7 });
  assert.equal(readUpdate(null), null);
});

test("buttons only carry a known decision and a real id", () => {
  const cb = (data: string, chat = priv(7)) => readUpdate({ callback_query: { id: "q", from: { id: 7 }, data, message: { message_id: 3, chat } } });
  assert.deepEqual(cb(`a:${ID}`), { kind: "button", from: 7, callbackId: "q", messageId: 3, decision: "approve", actionId: ID });
  assert.equal(cb(`x:${ID}`), null);
  assert.equal(cb("a:1 or 1=1"), null);
  assert.equal(cb(`a:${ID}`, { id: -1, type: "group" }), null);
  assert.ok(Buffer.byteLength(`a:${ID}`) <= 64); // Telegram's limit
});

test("replies become safe Telegram HTML with full links", () => {
  assert.equal(toTelegramHtml("**Hi** <b>&\n- one\n[Open](/tasks)", "https://x.com"), '<b>Hi</b> &lt;b&gt;&amp;\n• one\n<a href="https://x.com/tasks">Open</a>');
  assert.equal(toTelegramHtml("[x](javascript:alert)", "https://x.com"), "[x](javascript:alert)");
  assert.equal(dropApprovalLine("Ready.\n\nApprove it here: [Waiting for your approval](/assistant-approvals)"), "Ready.");
});

test("long messages are split, not cut", () => {
  const words = Array.from({ length: 3000 }, (_, i) => `w${i}`).join(" ");
  const parts = splitMessage(words);
  assert.ok(parts.length > 1 && parts.every((p) => p.length <= 3000));
  assert.equal(parts.join(" "), words);
  assert.equal(splitMessage("x".repeat(7000)).join("").length, 7000);
});

test("the stand-in sign-in never leaks out of its own work", async () => {
  assert.equal(actingUser(), null);
  const seen = await runAs({ id: "a", email: "a@x.com" }, async () => {
    await new Promise((r) => setTimeout(r, 5));
    return actingUser()?.id;
  });
  assert.equal(seen, "a");
  assert.equal(actingUser(), null);
});

test("the whole-account look-up is hers alone, stays in one account, and never reads secrets", async () => {
  assert.ok(!ACTION_TOOLS.some((t) => t.name === lookUpAccountData.name), "clients' assistants do not get it");
  for (const c of ["token", "access_token", "portal_token", "last_refresh_token", "api_key", "manage_token_hash", "secret", "token_secret_id", "connect_key"]) assert.ok(isSecretColumn(c), c);
  for (const c of ["amount_cents", "item_key", "code", "institution_name", "transcript"]) assert.ok(!isSecretColumn(c), c);
  for (const a of ["bank_transactions", "volant_reports", "portal_items", "sign_documents", "tasks", "workspace_members"]) assert.ok(ACCOUNT_AREAS.includes(a), a);
  for (const a of ["vault_items", "google_credentials", "microsoft_credentials", "profiles", "client_master_plans", "app_settings", "telegram_links"]) assert.ok(!ACCOUNT_AREAS.includes(a), a);

  const used: unknown[][] = [];
  const q: Record<string, unknown> = {};
  for (const m of ["select", "in", "eq", "neq", "ilike", "gte", "lte", "is", "not", "order", "limit", "range"]) q[m] = (...a: unknown[]) => { used.push([m, ...a]); return q; };
  q.then = (ok: (v: unknown) => void) => ok({ data: [{ id: 1, master_plan_id: "P", amount_cents: 250, token: "HUSH", description: "Coffee" }], error: null, count: 1 });
  const ctx = { planId: "P", userEmail: null, db: { from: () => q } } as unknown as ActionCtx;
  const out = await lookUpAccountData.read!({ area: "bank_transactions" }, ctx);
  assert.match(out, /Coffee/);
  assert.ok(!out.includes("HUSH"));
  assert.ok(used.some((u) => u[0] === "in" && u[1] === "master_plan_id" && String(u[2]) === "P"));
  assert.match(await lookUpAccountData.read!({ area: "vault_items" }, ctx), /no area/);
  assert.match(await lookUpAccountData.read!({ area: "client_portals", filters: [{ column: "token", op: "contains", value: "a" }] }, ctx), /never readable/);
  assert.match(await lookUpAccountData.read!({ area: "tasks", columns: ["title,workspaces(*)"] }, ctx), /not a column/);
  assert.match(await lookUpAccountData.read!({ area: "bank_transactions", sum: "amount_cents" }, ctx), /total of amount_cents is 250 across 1/);
});
