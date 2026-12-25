import { test } from "node:test";
import assert from "node:assert/strict";
import { batchEmail, type ProgramResult } from "../src/lib/prospectBatchEmail";
import { answersFor } from "../src/lib/qualifierRun";
import { boardIdFor } from "../src/lib/prospectBatch";

const base: ProgramResult = { key: "masterclass", board: "MasterClass Pipeline", listName: "Daily batch 2026-12-03 · MasterClass", scored: 3, high: 1, medium: 0, low: 1, skip: 1, reachOut: [{ name: "Eloise <Test>", url: "https://www.linkedin.com/in/eloise", priority: "HIGH" }], nurture: 1, notAdded: [], passedOver: 2, rowsLeft: 900 };

test("the batch email counts what went where and escapes names", () => {
  const m = batchEmail("2026-12-03", [base], [], "https://example.test");
  assert.equal(m.subject, "Prospect batch, Thursday, December 3: 1 to reach out, 1 to Nurture");
  assert.match(m.html, /Eloise &lt;Test&gt;/);
  assert.match(m.html, /1 High, 0 Medium, 1 Low, 1 Skip/);
  assert.match(m.html, /900 names left/);
});

test("a group at 150 names or fewer is flagged in the subject and at the top; 151 is not", () => {
  const at = (rowsLeft: number | null) => batchEmail("2026-12-03", [{ ...base, rowsLeft }], [], "https://example.test");
  assert.match(at(150).subject, /^Prospect list low \(.+: 150 left\)\. Prospect batch/);
  assert.match(at(150).html, /Time to add names/);
  assert.match(at(0).html, /has no names left to score/);
  for (const n of [151, null]) {
    assert.doesNotMatch(at(n).subject, /low/);
    assert.doesNotMatch(at(n).html, /Time to add names/);
  }
});

test("a day with nothing scored says so, with the problem", () => {
  const m = batchEmail("2026-12-03", [{ ...base, scored: 0, reachOut: [], nurture: 0 }], ["The prospect file was not found."], "https://example.test");
  assert.match(m.subject, /nobody new was added/);
  assert.match(m.html, /prospect file was not found/);
});

test("a link that is not https is not made clickable", () => {
  const m = batchEmail("2026-12-03", [{ ...base, reachOut: [{ name: "Eloise", url: "javascript:alert(1)", priority: "HIGH" }] }], [], "https://example.test");
  assert.doesNotMatch(m.html, /javascript:/);
});

test("a row the AI did not answer is never given a default score", () => {
  assert.deepEqual(answersFor(3, null), [null, null, null]);
  const out = { rows: [{ i: 2, fit: "YES", priority: "HIGH" }, { i: 3 }] };
  assert.deepEqual(answersFor(3, out), [null, out.rows[0], null]);
});

test("people with no email go on the LinkedIn pipeline when the program has one", () => {
  const split = { boardId: "email-board", linkedinBoardId: "linkedin-board" };
  assert.equal(boardIdFor(split, "eloise@example.com"), "email-board");
  assert.equal(boardIdFor(split, " "), "linkedin-board");
  assert.equal(boardIdFor(split, null), "linkedin-board");
  assert.equal(boardIdFor({ boardId: "one-board" }, null), "one-board");
});
