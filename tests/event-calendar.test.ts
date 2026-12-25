import test from "node:test";
import assert from "node:assert/strict";
import { addToCalendarLine, calendarToken, readCalendarToken, sessionIcs } from "../src/lib/eventCalendar";
import { renderEventEmail } from "../src/lib/eventEmails";

const s = { event: "masterclass", title: "Command Shift MasterClass", start: "2027-01-06T19:00:00.000Z", minutes: 60, joinUrl: "https://us06web.zoom.us/w/123?tk=abc_DEF.xyz&pwd=q1" };

test("the calendar token round-trips and a changed one is refused", () => {
  const t = calendarToken(s);
  assert.deepEqual(readCalendarToken(t), s);
  assert.equal(readCalendarToken("x" + t), null);
  assert.equal(readCalendarToken(""), null);
});

test("the calendar file has the class time, its length and the person's own Zoom link", () => {
  const ics = sessionIcs(s);
  assert.match(ics, /DTSTART:20270106T190000Z/);
  assert.match(ics, /DTEND:20270106T200000Z/);
  assert.ok(ics.includes(`URL:${s.joinUrl}`));
});

test("{{add_to_calendar}} becomes working links in the email, and is never left unfilled", () => {
  assert.equal((addToCalendarLine(s).match(/\]\(https:\/\/[^\s)]+\)/g) ?? []).length, 2);
  const mail = renderEventEmail({ kind: "confirm", event: "masterclass", template: { subject: "You're in", preview: "", body: "{{greeting}}\n\n{{add_to_calendar}}", button_label: "Join" }, occurrenceStart: s.start, joinUrl: s.joinUrl, contact: { id: "c1", first_name: "Eloise" } });
  assert.ok(!mail.html.includes("add_to_calendar"));
  assert.match(mail.html, />Google Calendar<\/a> · <a [^>]+>Apple or Outlook<\/a>/);
  const g = new URL(mail.html.match(/https:\/\/calendar\.google\.com[^"]+/)![0].replace(/&amp;/g, "&"));
  assert.equal(g.searchParams.get("location"), s.joinUrl);
  assert.equal(g.searchParams.get("dates"), "20270106T190000Z/20270106T200000Z");
});
