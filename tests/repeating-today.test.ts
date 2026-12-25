import { test } from "node:test";
import assert from "node:assert/strict";
import { repeatingToday, type RepeatingRow } from "../src/lib/repeatingToday";

const row = (over: Partial<RepeatingRow>): RepeatingRow => ({ id: "a", title: "Answer replies", priority: "high", cadence: "weekly", days_of_week: [1, 2, 3, 4, 5], day_of_month: null, time_of_day: null, ...over });

test("only tasks due that day and not checked off are listed, timed ones first", () => {
  const rows = [row({}), row({ id: "b", title: "Weekend only", days_of_week: [0, 6] }), row({ id: "c", title: "Paused", days_of_week: [] }), row({ id: "d", title: "Done already", cadence: "daily" }), row({ id: "e", title: "At nine thirty", cadence: "daily", time_of_day: "09:30" })];
  const list = repeatingToday(rows, new Set(["d"]), "2026-12-28"); // a Monday
  assert.deepEqual(list.map((r) => r.title), ["At nine thirty", "Answer replies"]);
  assert.equal(list[0].time, "9:30 AM");
  assert.equal(list[1].schedule, "Weekdays");
  assert.deepEqual(repeatingToday(rows, new Set(), "2026-12-27").map((r) => r.title), ["At nine thirty", "Weekend only", "Done already"]);
});

test("a web address in the title becomes the link", () => {
  const [a, b, c] = repeatingToday([row({ title: "Review the page: example.com/page/1" }), row({ title: "See https://example.com/x, then reply" }), row({ title: "Send 10 (LinkedIn/Facebook)" })], new Set(), "2026-12-28");
  assert.deepEqual([a.title, a.href], ["Review the page", "https://example.com/page/1"]);
  assert.equal(b.href, "https://example.com/x");
  assert.equal(c.href, null);
  const [d] = repeatingToday([row({ title: "Approve it: https://example.com/" })], new Set(), "2026-12-28");
  assert.deepEqual([d.title, d.href], ["Approve it", "https://example.com/"]);
});
