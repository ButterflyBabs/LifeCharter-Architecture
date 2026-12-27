// The repeating calendar entry for a series (second and fourth Thursdays at noon Mountain). Pure, so it can be tested.
// Times are written in America/Denver with its daylight-saving rules, so noon stays noon all year.

export const SERIES_TZ = "America/Denver";
export const SERIES_RRULE = "FREQ=MONTHLY;BYDAY=2TH,4TH;UNTIL=20271231T235959Z";
// Thanksgiving and the week of Christmas 2027.
export const SKIPPED_DATES = ["2027-11-25", "2027-12-23"];

// CRM tags, in the style the account already uses (lcmc-nov-25-attended). The dated one is added at every visit.
export const registeredTag = (series: string) => `${series}-registered`;
export const coachRequestTag = (series: string) => `${series}-coach-request`;
/** in-command-jan-14-2027-attended (the date in Mountain time). */
export function datedAttendedTag(series: string, startsAt: string): string {
  const d = new Intl.DateTimeFormat("en-US", { timeZone: SERIES_TZ, month: "short", day: "numeric", year: "numeric" }).format(new Date(startsAt));
  return `${series}-${d.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-attended`;
}
export const attendedTags = (series: string, startsAt: string) => [`${series}-attended`, datedAttendedTag(series, startsAt)];

export interface SeriesEntry {
  title: string;
  startsAt: string; // ISO, the first session this person is signed up for
  durationMin: number;
  joinUrl: string;
  details: string;
}

/** 2027-01-14T19:00:00Z -> 20270114T120000 (the wall clock in Mountain time). */
export function localStamp(iso: string, tz: string = SERIES_TZ): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}${p.month}${p.day}T${p.hour}${p.minute}${p.second}`;
}

const endIso = (e: SeriesEntry) => new Date(Date.parse(e.startsAt) + e.durationMin * 60_000).toISOString();

export function seriesGoogleUrl(e: SeriesEntry): string {
  const u = new URL("https://calendar.google.com/calendar/render");
  u.searchParams.set("action", "TEMPLATE");
  u.searchParams.set("text", e.title);
  u.searchParams.set("dates", `${localStamp(e.startsAt)}/${localStamp(endIso(e))}`);
  u.searchParams.set("ctz", SERIES_TZ);
  u.searchParams.set("recur", `RRULE:${SERIES_RRULE}`);
  u.searchParams.set("details", `Your personal join link: ${e.joinUrl}\n\n${e.details}\n\nNo session November 25 or December 23, 2027.`);
  u.searchParams.set("location", e.joinUrl);
  return u.toString();
}

export function seriesIcs(e: SeriesEntry, now: Date = new Date()): string {
  const clean = (t: string) => t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
  const time = localStamp(e.startsAt).slice(8);
  const skips = SKIPPED_DATES.map((d) => `${d.replace(/-/g, "")}${time}`).filter((s) => s > localStamp(e.startsAt));
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//LifeCharter Command Suite//Events//EN", "METHOD:PUBLISH",
    "BEGIN:VTIMEZONE", `TZID:${SERIES_TZ}`,
    "BEGIN:DAYLIGHT", "TZOFFSETFROM:-0700", "TZOFFSETTO:-0600", "TZNAME:MDT", "DTSTART:19700308T020000", "RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU", "END:DAYLIGHT",
    "BEGIN:STANDARD", "TZOFFSETFROM:-0600", "TZOFFSETTO:-0700", "TZNAME:MST", "DTSTART:19701101T020000", "RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU", "END:STANDARD",
    "END:VTIMEZONE",
    "BEGIN:VEVENT",
    "UID:in-command-series@lccommandsuite.com",
    `DTSTAMP:${now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
    `DTSTART;TZID=${SERIES_TZ}:${localStamp(e.startsAt)}`,
    `DTEND;TZID=${SERIES_TZ}:${localStamp(endIso(e))}`,
    `RRULE:${SERIES_RRULE}`,
    ...(skips.length ? [`EXDATE;TZID=${SERIES_TZ}:${skips.join(",")}`] : []),
    `SUMMARY:${clean(e.title)}`,
    `DESCRIPTION:${clean(`Your personal join link: ${e.joinUrl}\n\n${e.details}`)}`,
    `LOCATION:${clean(e.joinUrl)}`,
    `URL:${e.joinUrl}`,
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
}
