import { test } from "node:test";
import assert from "node:assert/strict";
import { newFeature, parseOldDirectory, personalDetail } from "../src/lib/featureDirectory";
import { ACTION_TOOLS, OWNER_TOOLS, openAiToolDefs, preparedToolByName } from "../src/lib/ai/actions/registry";
import { changeFeatureDirectory as change, readFeatureDirectory as read } from "../src/lib/ai/actions/featureDirectory";
import type { ActionCtx } from "../src/lib/ai/actions/types";

test("the old page is read whole; a repeated name is numbered, never dropped", () => {
  const page = 'x<script>\nconst D=[\n  ["Tasks","Daily Operations","`/tasks`","Say \\"hi\\"","No",""],\n["tasks","Daily Operations","","Two","Partial","n"]\n];\nconst $=1;';
  const out = parseOldDirectory(page);
  assert.ok(!("error" in out));
  assert.deepEqual(out.map((f) => f.name), ["Tasks", "tasks (2)"]);
  assert.equal(out[0].what, 'Say "hi"');
  assert.ok("error" in parseOldDirectory("<html>something else</html>"));
  assert.ok("error" in newFeature({ name: "x" }));
});

test("client names and emails are caught; ordinary wording is not", () => {
  const names = ["Pat Example", "Pat", "pat@client.com"];
  assert.match(personalDetail("Built after Pat Example's account broke", names)!, /client/);
  assert.match(personalDetail("ask jo@somewhere.org", names)!, /email/);
  assert.equal(personalDetail("Pat on the back. Write to support@lccommandsuite.com.", names), null);
  assert.equal(personalDetail("Every account can book a call", names), null);
});

const HOUSE = "33333333-3333-4333-8333-333333333333";
type Row = Record<string, unknown>;
const data: Record<string, Row[]> = {
  profiles: [{ id: "me", email: "amilynne@amilynnecarroll.com", full_name: "AmiLynne Carroll" }, { id: "c", email: "pat@client.com", full_name: "Pat Example" }],
  client_master_plans: [{ id: HOUSE, user_id: "me", client_name: "Primary" }, { id: "p2", user_id: "c", client_name: "Pat Example" }],
  feature_directory: [{ id: "f1", master_plan_id: HOUSE, name: "Tasks", area: "Daily Operations", location: "/tasks", what: "Your lists.", ai: "No", ai_note: "" }],
};
const from = (t: string) => {
  let rows = (data[t] ??= []);
  let op: (() => void) | null = null;
  let single = false;
  const q: Row = {};
  const chain = (fn: (...a: never[]) => void) => (...a: never[]) => { fn(...a); return q; };
  Object.assign(q, {
    select: chain(() => {}), order: chain(() => {}), limit: chain(() => {}),
    eq: chain((k: string, v: unknown) => { rows = rows.filter((r) => r[k] === v); }),
    ilike: chain((k: string, v: string) => { rows = rows.filter((r) => String(r[k]).toLowerCase() === v.toLowerCase()); }),
    insert: chain((r: Row) => { const n = { id: `n${data[t].length}`, ...r }; data[t].push(n); rows = [n]; }),
    upsert: chain((r: Row) => { data[t] = [...data[t].filter((x) => x.id !== r.id), r]; }),
    update: chain((r: Row) => { op = () => rows.forEach((x) => Object.assign(x, r)); }),
    delete: chain(() => { op = () => { const gone = rows; data[t] = data[t].filter((x) => !gone.includes(x)); }; }),
    maybeSingle: chain(() => { single = true; }), single: chain(() => { single = true; }),
    then: (ok: (v: unknown) => void) => { op?.(); ok({ data: single ? rows[0] ?? null : rows, error: null }); },
  });
  return q;
};
const ctx = (planId: string) => ({ planId, userEmail: "amilynne@amilynnecarroll.com", db: { from } }) as unknown as ActionCtx;

test("Eloise can add, change, remove and undo, only in Babs's account and never with client details", async () => {
  const me = ctx(HOUSE);
  const add = { action: "add", name: "Reminders", area: "Daily Operations", what: "One-off nudges." };
  assert.ok("preview" in (await change.plan!(add, me)));
  assert.equal(data.feature_directory.length, 1, "nothing changes before Approve");
  const done = await change.run!(add, me);
  assert.equal(data.feature_directory[1].updated_by, "Eloise");
  await change.undo!(done.undo!, me);
  assert.equal(data.feature_directory.length, 1);

  const upd = { action: "update", name: "task", what: "Your lists and counts." };
  const p = await change.plan!(upd, me);
  assert.ok("preview" in p && /now: Your lists\.[\s\S]*new: Your lists and counts\./.test(p.preview.lines.join("\n")));
  const u = await change.run!(upd, { ...me });
  assert.equal(data.feature_directory[0].what, "Your lists and counts.");
  assert.equal(data.feature_directory[0].area, "Daily Operations");
  assert.ok(u.undo);

  for (const what of ["Fixed for Pat Example", "Ask pat@client.com"]) assert.ok("error" in (await change.plan!({ ...add, what }, me)), what);
  assert.ok("error" in (await change.plan!(add, ctx("p2"))), "not in a client's account");
  assert.match(await read.read!({}, ctx("p2")), /only in Babs's own account/);
  assert.match(await read.read!({ search: "lists" }, me), /Tasks/);

  const gone = await change.run!({ action: "remove", name: "Tasks" }, me);
  assert.equal(data.feature_directory.length, 0);
  await change.undo!(gone.undo!, me);
  assert.equal(data.feature_directory[0].name, "Tasks");
});

test("the tools are the owner's alone", () => {
  for (const t of OWNER_TOOLS) {
    assert.ok(!ACTION_TOOLS.includes(t));
    assert.ok(!openAiToolDefs().some((d) => d.function.name === t.name));
  }
  assert.equal(change.ownerOnly, true);
  assert.equal(preparedToolByName("change_feature_directory"), change);
});
