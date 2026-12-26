import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { sessionUser } from "@/lib/authz";
import { parsePlayerLink, type LiveState } from "@/lib/community/live";
import { checkLive, lifecycle } from "@/lib/community/liveServer";

export const dynamic = "force-dynamic";

// Everyone watching asks often; ask Cloudflare at most once every few seconds.
let cached: { at: number; state: LiveState } | null = null;

async function member() {
  const user = await sessionUser().catch(() => null);
  if (!user) return null;
  const db = createServerClient();
  const [{ data: profile }, { data: admin }] = await Promise.all([
    db.from("cm_profiles").select("user_id").eq("user_id", user.id).eq("status", "active").maybeSingle(),
    db.from("cm_admins").select("user_id").eq("user_id", user.id).maybeSingle(),
  ]);
  return profile || admin ? { db, admin: Boolean(admin) } : null;
}

export async function GET() {
  const me = await member();
  if (!me) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  if (!cached || Date.now() - cached.at > 8000) cached = { at: Date.now(), state: await checkLive(me.db) };
  return NextResponse.json(cached.state);
}

// Admins: save the player link and the title of the next broadcast.
export async function POST(req: Request) {
  const me = await member();
  if (!me?.admin) return NextResponse.json({ error: "Only an admin can set up the live room." }, { status: 403 });
  const body = (await req.json().catch(() => ({}))) as { link?: string; title?: string };
  const row: Record<string, unknown> = { id: 1, updated_at: new Date().toISOString() };

  if (typeof body.title === "string") row.title = body.title.trim().slice(0, 120) || null;
  if (typeof body.link === "string" && body.link.trim()) {
    const link = parsePlayerLink(body.link);
    if (!link) return NextResponse.json({ error: "That doesn't look like a Cloudflare player link. Paste the Embed code or HLS Manifest URL of your live input, never the stream key." }, { status: 400 });
    const state = await lifecycle(link.host, link.inputId);
    if (!state) return NextResponse.json({ error: "Cloudflare didn't answer for that link. Check you copied all of it and try again." }, { status: 400 });
    if (!state.isInput) return NextResponse.json({ error: "That link is for a single video. Copy the one from your live input." }, { status: 400 });
    row.player_host = link.host;
    row.input_id = link.inputId;
  }

  const { error } = await me.db.from("cm_live_room").upsert(row);
  if (error) return NextResponse.json({ error: "We couldn't save that. Please try again." }, { status: 500 });
  // A title typed while on air renames the broadcast too.
  if (row.title) await me.db.from("cm_live_sessions").update({ title: row.title }).is("ended_at", null);
  cached = null;
  return NextResponse.json({ ok: true });
}
