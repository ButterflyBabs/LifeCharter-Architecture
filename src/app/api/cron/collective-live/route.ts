import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { checkLive } from "@/lib/community/liveServer";

export const dynamic = "force-dynamic";

// Every two minutes: note a broadcast (and when it ends) even if nobody has the
// Collective open, so its replay is never missed.
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && (request.headers.get("authorization") || "") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const state = await checkLive(createServerClient());
  return NextResponse.json({ ok: true, configured: state.configured, live: state.live });
}
