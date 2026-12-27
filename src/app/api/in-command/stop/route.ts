import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { SERIES_NAME } from "@/lib/series";

export const dynamic = "force-dynamic";

// "Stop these reminders". Opening the link only shows a button, so an email scanner that follows links changes nothing.
const page = (title: string, body: string, status = 200) =>
  new NextResponse(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body style="margin:0;background:#FBF8F1;color:#1F2B3A;font-family:Arial,sans-serif"><main style="max-width:440px;margin:0 auto;padding:64px 20px;text-align:center"><h1 style="font-family:Georgia,serif;font-size:24px">${title}</h1>${body}</main></body></html>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
  );

async function find(request: Request) {
  const token = new URL(request.url).searchParams.get("t") || "";
  const db = createServerClient();
  const { data: r } = token ? await db.from("event_registrations").select("email, events(series)").eq("token", token).maybeSingle() : { data: null };
  const series = (r?.events as unknown as { series: string | null } | null | undefined)?.series;
  return { db, email: r?.email as string | undefined, series };
}

const gone = () => page("You're not on the list", "<p>There's nothing more to stop. You can sign up again any time.</p>", 404);

export async function GET(request: Request) {
  const { email, series } = await find(request);
  if (!email || !series) return gone();
  return page("Stop these reminders?", `<p>You'll be taken off the coming sessions of ${SERIES_NAME}. Remember to remove the entry from your calendar too.</p><form method="post"><button style="border:0;border-radius:999px;background:#2E7C83;color:#fff;font-weight:bold;font-size:15px;padding:12px 26px;cursor:pointer">Stop the reminders</button></form>`);
}

export async function POST(request: Request) {
  const { db, email, series } = await find(request);
  if (!email || !series) return gone();
  const { data: ev } = await db.from("events").select("id").eq("series", series).gt("starts_at", new Date().toISOString());
  const ids = ((ev ?? []) as { id: string }[]).map((e) => e.id);
  if (ids.length) {
    const { error } = await db.from("event_registrations").delete().eq("email", email).in("event_id", ids);
    if (error) return page("That didn't work", "<p>Please try the link again in a few minutes.</p>", 500);
  }
  return page("Done", "<p>No more reminders. You're welcome back any time.</p>");
}
