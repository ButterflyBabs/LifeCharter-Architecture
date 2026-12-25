import test from "node:test";
import assert from "node:assert/strict";
import { applyBrackets, bracketsIn, cleanValue, fillableBrackets } from "../src/lib/dmBrackets";
import { dmLabel, isConnectionNote, partnerNextStage, partnerStep, savedConnectionNote, scriptsForBoard } from "../src/lib/dmSteps";

const MSG = "Thank you for telling me that, Eloise. [One sentence about what they said.]\n\nI'll be plain.";
const B = "[One sentence about what they said.]";

test("only the bracket changes; every other word stays as approved", () => {
  const r = applyBrackets(MSG, { [B]: "Losing the week to small decisions wears a founder down" });
  assert.equal(r.text, MSG.replace(B, "Losing the week to small decisions wears a founder down."));
  assert.equal(r.filled, 1);
  assert.deepEqual(r.left, []);
});

test("a bracket with no usable value stays for the person to fill in", () => {
  for (const v of [null, "", "   ", "See https://example.com", "[something]", "x".repeat(301), 7]) {
    const r = applyBrackets(MSG, { [B]: v });
    assert.equal(r.text, MSG);
    assert.equal(r.filled, 0);
    assert.deepEqual(r.left, [B]);
  }
});

test("a phrase in the middle of a sentence does not bring its own full stop", () => {
  const r = applyBrackets("I noticed your work with [who they coach]. You help the leader.", { "[who they coach]": "new managers." });
  assert.equal(r.text, "I noticed your work with new managers. You help the leader.");
});

test("links, dates and prices are never handed to the assistant", () => {
  const t = "Hi [who they coach], join [date] at [time]: [their personal link: on their card]";
  assert.deepEqual(fillableBrackets(t), ["[who they coach]"]);
  assert.equal(bracketsIn(t).length, 4);
  assert.match(applyBrackets(t, { "[date]": "Friday" }).text, /\[date\]/);
});

test("dashes and quote marks are tidied out of a value", () => {
  assert.equal(cleanValue('"The invoices — and the hiring"'), "The invoices, and the hiring");
});

test("partner messages show only on a partner pipeline, and nothing else shows there", () => {
  const scripts = [{ title: "Partner DM · LinkedIn 2 · First message" }, { title: "MasterClass DM · LinkedIn 2 · Invite" }];
  const partner = [{ key: "to_reach" }, { key: "affiliate_active" }];
  assert.deepEqual(scriptsForBoard(scripts, partner), [scripts[0]]);
  assert.deepEqual(scriptsForBoard(scripts, [{ key: "to_reach" }]), [scripts[1]]);
  assert.deepEqual(scriptsForBoard([scripts[1]], partner), [scripts[1]], "an account with no partner messages still sees its own scripts");
});

test("each partner stage suggests the right message and the right next stage", () => {
  assert.equal(partnerStep("to_reach"), 1);
  assert.equal(partnerStep("connect_sent"), null);
  assert.equal(partnerStep("connected"), 2);
  assert.equal(partnerStep("sent", "Partner DM · LinkedIn 2 · First message"), 3);
  assert.equal(partnerStep("sent", "Partner DM · LinkedIn 3 · The invitation"), 4);
  assert.equal(partnerStep("sent", "Partner DM · LinkedIn 4 · Last note"), null);
  assert.equal(partnerStep("conversation", "Partner DM · LinkedIn 2 · First message"), 5);
  assert.equal(partnerNextStage("Partner DM · LinkedIn 1 · Connection note"), "connect_sent");
  assert.equal(partnerNextStage("Partner DM · LinkedIn 9 · Reply: no thanks"), "not_now");
  assert.equal(partnerNextStage("Partner DM · LinkedIn 3 · The invitation"), null);
  assert.equal(isConnectionNote("Partner DM · LinkedIn 1 · Connection note"), true);
  assert.equal(isConnectionNote("Partner DM · LinkedIn 2 · First message"), false);
  assert.equal(dmLabel("Partner DM · LinkedIn 2 · First message"), "LinkedIn 2 · First message");
});

test("a note saved on the card is used as written, on one line or several", () => {
  assert.equal(savedConnectionNote("Coach\nConnection note: Hi Eloise, hello.\n[2026-12-25] Sent"), "Hi Eloise, hello.");
  assert.equal(savedConnectionNote("Coach\nConnection note: “Hi Eloise.\nBabs”\n\n[2026-12-25] Sent"), "Hi Eloise.\nBabs");
  assert.equal(savedConnectionNote("Coach"), null);
  assert.equal(savedConnectionNote(null), null);
});
