import { test } from "node:test";
import assert from "node:assert/strict";
import { attendedTags, localStamp, SERIES_RRULE, seriesGoogleUrl, seriesIcs, SKIPPED_DATES } from "../src/lib/seriesCalendar";

const entry = { title: "In Command: Live from the Sacred Middle", startsAt: "2027-01-14T19:00:00.000Z", durationMin: 60, joinUrl: "https://us02web.zoom.us/w/123?tk=abc", details: "Pause. Assess. Decide." };

test("keeps noon Mountain on both sides of daylight saving", () => {
  assert.equal(localStamp("2027-01-14T19:00:00.000Z"), "20270114T120000");
  assert.equal(localStamp("2027-04-08T18:00:00.000Z"), "20270408T120000");
});

test("the series repeats on the second and fourth Thursdays and skips the two holiday weeks", () => {
  const ics = seriesIcs(entry, new Date("2026-12-27T00:00:00Z"));
  assert.ok(ics.includes("DTSTART;TZID=America/Denver:20270114T120000"));
  assert.ok(ics.includes(`RRULE:${SERIES_RRULE}`));
  assert.ok(ics.includes("EXDATE;TZID=America/Denver:20271125T120000,20271223T120000"));
  assert.ok(ics.includes("BEGIN:VTIMEZONE"));
  assert.ok(ics.includes("LOCATION:https://us02web.zoom.us/w/123?tk=abc"));
  assert.deepEqual(SKIPPED_DATES, ["2027-11-25", "2027-12-23"]);
});

test("Google gets the same repeat rule in Mountain time", () => {
  const u = new URL(seriesGoogleUrl(entry));
  assert.equal(u.searchParams.get("ctz"), "America/Denver");
  assert.equal(u.searchParams.get("dates"), "20270114T120000/20270114T130000");
  assert.equal(u.searchParams.get("recur"), `RRULE:${SERIES_RRULE}`);
  assert.equal(u.searchParams.get("location"), entry.joinUrl);
});

test("attendance adds a tag for the series and one with the Mountain date", () => {
  assert.deepEqual(attendedTags("in-command", "2027-01-14T19:00:00.000Z"), ["in-command-attended", "in-command-jan-14-2027-attended"]);
});
