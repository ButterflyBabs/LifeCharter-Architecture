import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { SERIES_LINE, SERIES_NAME, worksheetUrl } from "@/lib/series";
import { seriesIcs } from "@/lib/seriesCalendar";

export const dynamic = "force-dynamic";

// The repeating calendar file for one person (their private token is the key), with their own join link.
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("t") || "";
  const db = createServerClient();
  const { data: r } = token ? await db.from("event_registrations").select("join_url, events(starts_at, duration_min, series)").eq("token", token).maybeSingle() : { data: null };
  const e = r?.events as unknown as { starts_at: string; duration_min: number; series: string | null } | null | undefined;
  if (!r?.join_url || !e?.series) return NextResponse.json({ error: "That calendar link has expired. Sign up again to get a new one." }, { status: 404 });
  const ics = seriesIcs({ title: SERIES_NAME, startsAt: e.starts_at, durationMin: e.duration_min, joinUrl: r.join_url as string, details: `${SERIES_LINE}\n\nWorksheet: ${worksheetUrl()}` });
  return new NextResponse(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="in-command.ics"', "Cache-Control": "no-store" } });
}
