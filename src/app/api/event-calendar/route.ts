import { readCalendarToken, sessionIcs } from "@/lib/eventCalendar";

export const dynamic = "force-dynamic";

// Public: the Apple and Outlook link in the Zoom event emails. The signed token is the key; nothing is looked up.
export async function GET(req: Request) {
  const s = readCalendarToken(new URL(req.url).searchParams.get("t") ?? "");
  if (!s) return new Response("This calendar link isn't valid.", { status: 404 });
  return new Response(sessionIcs(s), {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="${s.event}.ics"`, "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}
