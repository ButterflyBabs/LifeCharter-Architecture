import { test } from "node:test";
import assert from "node:assert/strict";
import { blockedInTelegram, dropApprovalLine, readUpdate, redact, splitMessage, toTelegramHtml, validSecret, webhookSecret } from "../src/lib/telegram";
import { ACTION_TOOLS, openAiToolDefs } from "../src/lib/ai/actions/registry";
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

test("every blocked tool exists, and is not offered in Telegram", () => {
  const names = new Set(ACTION_TOOLS.map((t) => t.name));
  for (const n of ["portal_status", "add_portal_item", "client_care_status", "list_courses", "list_agreements", "read_my_pages", "remove_team_member", "add_team_member", "change_member_access", "set_member_access_end"]) {
    assert.ok(names.has(n), n);
    assert.ok(blockedInTelegram(n), n);
  }
  const offered = openAiToolDefs(blockedInTelegram).map((t) => t.function.name);
  assert.ok(!offered.some(blockedInTelegram));
  assert.ok(offered.includes("create_task") && offered.includes("create_reminder"));
  assert.equal(openAiToolDefs().length, ACTION_TOOLS.length); // the app itself keeps every tool
});

// A new client-portal, course, agreement, custom page, client-care or bank tool must be decided on, not slip through.
test("no tool on a private area is left open", () => {
  const priv = /^\/api\/(client-portal|client-care|programs|agreements|custom-pages|bank-feeds|coaching)/;
  for (const t of ACTION_TOOLS) if (priv.test(t.apiPath)) assert.ok(blockedInTelegram(t.name), t.name);
  for (const t of ACTION_TOOLS) if (t.kind === "write" && t.apiPath.startsWith("/api/workspaces/team")) assert.ok(blockedInTelegram(t.name), t.name);
});

test("account, card and Social Security numbers never go out; ordinary numbers do", () => {
  for (const s of ["Card 4242 4242 4242 4242", "account number: 000123456789", "routing # 021000021", "SSN 123-45-6789", "IBAN GB29 NWBK 6016 1331 9268 19"]) assert.match(redact(s), /\[hidden\]/, s);
  for (const s of ["Call 303-555-0142 at 10:30", "$12,500 of $20,000 this month", "Due 2026-12-24", `Open /x?id=${ID}`, "163 contacts, 9504 sends"]) assert.equal(redact(s), s);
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
