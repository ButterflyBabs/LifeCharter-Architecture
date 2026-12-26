// Ask Cloudflare whether the host is on air, and keep a record of each
// broadcast so it becomes a replay by itself.
import { createServerClient } from "@/lib/supabase/server";
import { webRtcPlayUrl, type LiveSession, type LiveState } from "./live";

type Db = ReturnType<typeof createServerClient>;

// Public endpoint the Stream player itself uses; no key needed.
export async function lifecycle(host: string, inputId: string): Promise<{ isInput: boolean; live: boolean; videoUid: string | null } | null> {
  try {
    const res = await fetch(`https://${host}/${inputId}/lifecycle`, { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!res.ok) return null;
    const d = (await res.json()) as { isInput?: boolean; live?: boolean; videoUID?: string | null };
    return { isInput: Boolean(d.isInput), live: Boolean(d.live), videoUid: d.videoUID ?? null };
  } catch {
    return null;
  }
}

const SESSION = "id, kind, video_uid, player_host, title, started_at, ended_at";

// The host's page says "still here" every few seconds while it broadcasts.
export const STALE_MS = 90_000;

export async function checkLive(db: Db): Promise<LiveState> {
  const { data: room } = await db.from("cm_live_room").select("player_host, input_id, title").eq("id", 1).maybeSingle();
  if (!room?.player_host || !room.input_id) return { configured: false, live: false, session: null };

  // A broadcast from the Collective itself: its own page tells us it is on air.
  const { data: own } = await db
    .from("cm_live_sessions")
    .select(`${SESSION}, heartbeat_at`)
    .eq("kind", "browser")
    .eq("hidden", false)
    .is("ended_at", null)
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (own) {
    const { heartbeat_at, ...session } = own as LiveSession & { heartbeat_at: string | null };
    const seen = heartbeat_at ?? session.started_at;
    if (Date.now() - Date.parse(seen) < STALE_MS) {
      return { configured: true, live: true, session, play: webRtcPlayUrl(room.player_host as string, room.input_id as string) };
    }
    await db.from("cm_live_sessions").update({ ended_at: seen }).eq("id", session.id);
  }

  const state = await lifecycle(room.player_host as string, room.input_id as string);
  const now = new Date().toISOString();
  if (state?.live && state.videoUid) {
    await db.from("cm_live_sessions").update({ ended_at: now }).eq("kind", "stream").is("ended_at", null).neq("video_uid", state.videoUid);
    await db
      .from("cm_live_sessions")
      .upsert({ video_uid: state.videoUid, player_host: room.player_host, title: (room.title as string) || "Live session" }, { onConflict: "video_uid", ignoreDuplicates: true });
    await db.from("cm_live_sessions").update({ ended_at: null }).eq("video_uid", state.videoUid);
    const { data } = await db.from("cm_live_sessions").select(SESSION).eq("video_uid", state.videoUid).maybeSingle();
    return { configured: true, live: true, session: (data as LiveSession) ?? null };
  }
  // Only a clear "not live" ends a broadcast; if Cloudflare can't be reached, leave things as they are.
  if (state) await db.from("cm_live_sessions").update({ ended_at: now }).eq("kind", "stream").is("ended_at", null);
  return { configured: true, live: false, session: null };
}
