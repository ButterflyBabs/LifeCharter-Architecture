import { test } from "node:test";
import assert from "node:assert/strict";
import { masterclassMeetingId, sessionToAdvertise, withLastSessionOf2026, type ZoomSchedule } from "../src/lib/zoom";
import { registrantOccurrence } from "../src/lib/eventEmails";

// Noon Mountain: 19:00 UTC in winter, 18:00 UTC once daylight time starts (Mar 14, 2027).
const at = (start: string) => ({ start, duration: 60 });
const occurrences = [at("2026-12-16T19:00:00.000Z"), at("2027-01-06T19:00:00.000Z"), at("2027-01-13T19:00:00.000Z"), at("2027-03-10T19:00:00.000Z"), at("2027-03-17T18:00:00.000Z")];
const schedule: ZoomSchedule = { occurrences, next: null };
const shown = (now: string) => sessionToAdvertise(occurrences, new Date(now))?.start.slice(0, 10) ?? null;

test("the page moves to next week's class at noon Mountain, not when class ends", () => {
  assert.equal(shown("2027-01-06T18:59:59Z"), "2027-01-06");
  assert.equal(shown("2027-01-06T19:00:00Z"), "2027-01-13");
  assert.equal(shown("2027-01-06T19:30:00Z"), "2027-01-13");
});
test("weeks off are skipped, daylight time holds noon, and the end of the run shows no date", () => {
  assert.equal(shown("2026-12-16T19:00:00Z"), "2027-01-06");
  assert.equal(shown("2027-03-17T17:59:59Z"), "2027-03-17");
  assert.equal(shown("2027-03-17T18:00:00Z"), null);
});
test("a MasterClass sign-up during class is for next week; other events keep the running session", () => {
  const reg = "2027-01-06T19:20:00Z";
  const now = new Date("2027-01-06T19:25:00Z");
  assert.equal(registrantOccurrence(schedule, reg, now, "masterclass")?.start, "2027-01-13T19:00:00.000Z");
  assert.equal(registrantOccurrence(schedule, reg, now, "incubator")?.start, "2027-01-06T19:00:00.000Z");
  assert.equal(registrantOccurrence(schedule, "2027-01-06T18:50:00Z", now, "masterclass")?.start, "2027-01-06T19:00:00.000Z");
});
test("extending the series never turns last year's registrants into January 6 registrants", () => {
  const list = withLastSessionOf2026(masterclassMeetingId(), [at("2027-01-06T19:00:00.000Z"), at("2027-01-13T19:00:00.000Z")]);
  const sch: ZoomSchedule = { occurrences: list.sort((a, b) => a.start.localeCompare(b.start)), next: null };
  const now = new Date("2027-01-05T19:30:00Z");
  assert.equal(registrantOccurrence(sch, "2026-10-14T17:58:31Z", now, "masterclass"), null);
  assert.equal(registrantOccurrence(sch, "2026-12-16T13:59:47Z", now, "masterclass"), null);
  assert.equal(registrantOccurrence(sch, "2026-12-20T15:00:00Z", now, "masterclass")?.start, "2027-01-06T19:00:00.000Z");
  assert.equal(withLastSessionOf2026(masterclassMeetingId(), occurrences).length, occurrences.length);
  assert.equal(withLastSessionOf2026("1", []).length, 0);
});
