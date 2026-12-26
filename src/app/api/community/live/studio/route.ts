import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { sessionUser } from "@/lib/authz";
import { parsePublishLink } from "@/lib/community/live";

export const dynamic = "force-dynamic";

// The host's side of "Go live": admins only.
async function admin() {
  const user = await sessionUser().catch(() => null);
  if (!user) return null;
  const db = createServerClient();
  const { data } = await db.from("cm_admins").select("user_id").eq("user_id", user.id).maybeSingle();
  return data ? db : null;
}

const refuse = () => NextResponse.json({ error: "Only an admin can go live." }, { status: 403 });
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

async function setup(db: ReturnType<typeof createServerClient>) {
  const [{ data: room }, { data: secret }] = await Promise.all([
    db.from("cm_live_room").select("player_host, input_id, title").eq("id", 1).maybeSingle(),
    db.from("cm_live_secrets").select("publish_url").eq("id", 1).maybeSingle(),
  ]);
  return {
    host: (room?.player_host as string | null) ?? null,
    inputId: (room?.input_id as string | null) ?? null,
    title: (room?.title as string | null) ?? "",
    publishUrl: (secret?.publish_url as string | null) ?? null,
  };
}

// Whether Go live is ready. The private link is not included here.
export async function GET() {
  const db = await admin();
  if (!db) return refuse();
  const s = await setup(db);
  return NextResponse.json({ ready: Boolean(s.host && s.inputId && s.publishUrl), title: s.title });
}

export async function POST(req: Request) {
  const db = await admin();
  if (!db) return refuse();
  const body = (await req.json().catch(() => ({}))) as { action?: string; link?: string; title?: string; id?: string };
  const now = new Date().toISOString();
  const s = await setup(db);

  if (body.action === "link") {
    const link = parsePublishLink(body.link ?? "");
    if (!link) return fail("That isn't the go-live link. In Cloudflare, open your live input and copy the WebRTC (WHIP) URL. It ends in /webRTC/publish.");
    if (!s.host) return fail("Save the player link first.");
    if (link.host !== s.host) return fail("That link is from a different Cloudflare account than your player link.");
    const { error } = await db.from("cm_live_secrets").upsert({ id: 1, publish_url: link.url, updated_at: now });
    return error ? fail("We couldn't save that. Please try again.", 500) : NextResponse.json({ ok: true });
  }

  if (!s.host || !s.inputId || !s.publishUrl) return fail("Go live isn't set up yet.");

  // The link is handed to the host's own page at the moment it is needed.
  if (body.action === "open") return NextResponse.json({ publishUrl: s.publishUrl });

  if (body.action === "start") {
    const title = (body.title ?? "").trim().slice(0, 120) || "Live session";
    await db.from("cm_live_sessions").update({ ended_at: now }).is("ended_at", null).eq("hidden", false);
    const { data, error } = await db
      .from("cm_live_sessions")
      .insert({ kind: "browser", video_uid: null, player_host: s.host, title, heartbeat_at: now })
      .select("id")
      .single();
    if (error || !data) return fail("We couldn't start the session. Please try again.", 500);
    await db.from("cm_live_room").update({ title, updated_at: now }).eq("id", 1);
    return NextResponse.json({ id: data.id });
  }

  if ((body.action === "beat" || body.action === "end") && body.id) {
    // A beat after a dropped connection puts the broadcast back on air.
    const change = body.action === "beat" ? { heartbeat_at: now, ended_at: null } : { heartbeat_at: now, ended_at: now };
    const { error } = await db.from("cm_live_sessions").update(change).eq("id", body.id).eq("kind", "browser");
    return error ? fail("That didn't save.", 500) : NextResponse.json({ ok: true });
  }
  return fail("Unknown request.");
}
