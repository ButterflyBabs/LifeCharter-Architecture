"use client";

// The live room on the Live page: watch and comment while the host is on air,
// and watch earlier broadcasts.
import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Flag, PlayCircle, Radio, Trash2 } from "lucide-react";
import { useCommunity } from "@/lib/community/context";
import { playerUrl, type LiveSession, type LiveState } from "@/lib/community/live";
import { COLLECTIVE_BASE_URL } from "@/lib/collective";
import { GO_LIVE_EVENT } from "./GoLive";
import { LiveVideo, ReplayVideo } from "./LivePlayers";
import { ReportDialog, type ReportTarget } from "./ReportDialog";
import { Avatar, Button, Card, ErrorNote, Input, Label } from "./ui";

// Ask every so often whether the host is on air. Stops if there is no live room.
export function useLiveState(every = 20_000) {
  const [state, setState] = useState<LiveState | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const ask = async () => {
      let next: LiveState | null = null;
      if (!document.hidden) {
        next = await fetch("/api/community/live", { cache: "no-store" })
          .then((r) => (r.ok ? (r.json() as Promise<LiveState>) : null))
          .catch(() => null);
        if (!stopped && next) setState(next);
      }
      if (!stopped && next?.configured !== false) timer = setTimeout(ask, every);
    };
    void ask();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [every, round]);
  return { state, refresh: useCallback(() => setRound((n) => n + 1), []) };
}

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

function Player({ host, id, title }: { host: string; id: string; title: string }) {
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
      <iframe src={playerUrl(host, id)} title={title} className="absolute inset-0 h-full w-full border-0" allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture" allowFullScreen />
    </div>
  );
}

export function LiveRoom() {
  const { supabase, isAdmin } = useCommunity();
  const { state, refresh } = useLiveState(12_000);
  const [past, setPast] = useState<LiveSession[]>([]);
  const [open, setOpen] = useState<string | null>(null);
  const [watchHere, setWatchHere] = useState(false);
  const onAir = state?.live ? state.session : null;

  const loadPast = useCallback(async () => {
    const { data } = await supabase
      .from("cm_live_sessions")
      .select("id, kind, video_uid, player_host, title, started_at, ended_at")
      .eq("hidden", false)
      .not("ended_at", "is", null)
      .order("started_at", { ascending: false })
      .limit(30);
    setPast((data as LiveSession[]) ?? []);
  }, [supabase]);
  useEffect(() => {
    void loadPast();
  }, [loadPast, onAir?.id]);

  async function remove(s: LiveSession) {
    const own = s.kind === "browser";
    if (!window.confirm(own ? `Delete the replay "${s.title}" for good? It can't be brought back.` : `Remove the replay "${s.title}" from the Collective?`)) return;
    if (own) {
      // Its recordings are ours, so deleting them frees the space.
      const { data } = await supabase.from("cm_live_parts").select("path").eq("session_id", s.id);
      const paths = ((data as { path: string }[]) ?? []).map((p) => p.path);
      if (paths.length) await supabase.storage.from("live-replays").remove(paths);
      await supabase.from("cm_live_parts").delete().eq("session_id", s.id);
    }
    await supabase.from("cm_live_sessions").update({ hidden: true }).eq("id", s.id);
    void loadPast();
  }

  return (
    <div className="mb-5 space-y-4">
      {isAdmin && <GoLiveBar />}
      {isAdmin && <Setup configured={state?.configured} onSaved={refresh} />}
      {onAir && (
        <Card className="space-y-3 p-4">
          <p className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-[#B3261E] px-2.5 py-0.5 text-[12px] font-bold text-white">● LIVE NOW</span>
            <span className="font-editorial text-[21px] font-semibold text-[var(--cm-ink)]">{onAir.title}</span>
          </p>
          {onAir.kind === "browser" ? (
            // The host watches herself on the Go live screen, not here.
            !isAdmin || watchHere ? (
              state?.play && <LiveVideo url={state.play} title={onAir.title} />
            ) : (
              <Button size="sm" variant="outline" onClick={() => setWatchHere(true)}>
                <PlayCircle className="h-4 w-4" /> Watch as a member sees it
              </Button>
            )
          ) : (
            <Player host={onAir.player_host} id={onAir.video_uid!} title={onAir.title} />
          )}
          <Comments sessionId={onAir.id} />
        </Card>
      )}
      {past.length > 0 && (
        <div className="space-y-3">
          <h2 className="font-editorial text-[21px] font-semibold text-[var(--cm-ink)]">From the live room</h2>
          {past.map((s) => (
            <Card key={s.id} className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0">
                  <span className="block text-[15px] font-semibold text-[var(--cm-ink)]">{s.title}</span>
                  <span className="block text-[12.5px] text-[var(--cm-muted)]">{when(s.started_at)}</span>
                </span>
                <span className="flex items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setOpen(open === s.id ? null : s.id)}>
                    <PlayCircle className="h-4 w-4" /> {open === s.id ? "Close" : "Watch"}
                  </Button>
                  {isAdmin && (
                    <button type="button" onClick={() => void remove(s)} aria-label={`Remove ${s.title}`} className="rounded-lg p-1.5 text-[var(--cm-muted)] hover:bg-black/5">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </span>
              </div>
              {open === s.id && (
                <>
                  {s.kind === "browser" ? <ReplayVideo sessionId={s.id} title={s.title} /> : <Player host={s.player_host} id={s.video_uid!} title={s.title} />}
                  <Comments sessionId={s.id} />
                </>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

interface Comment {
  id: string;
  user_id: string;
  body: string;
  created_at: string;
  cm_profiles: { display_name: string | null; avatar_url: string | null } | null;
}

export function Comments({ sessionId }: { sessionId: string }) {
  const { supabase, userId, isAdmin, blockedIds } = useCommunity();
  const [list, setList] = useState<Comment[]>([]);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ReportTarget | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("cm_live_comments")
      .select("id, user_id, body, created_at, cm_profiles(display_name, avatar_url)")
      .eq("session_id", sessionId)
      .order("created_at", { ascending: false })
      .limit(200);
    setList(((data as unknown as Comment[]) ?? []).reverse());
  }, [supabase, sessionId]);

  useEffect(() => {
    void load();
    // Its own channel name: the same comments can be open twice (Live page and Go live screen).
    const ch = supabase
      .channel(`cm-live-${sessionId}-${Math.random().toString(36).slice(2, 8)}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "cm_live_comments" }, () => void load())
      .subscribe();
    const timer = setInterval(() => void load(), 15_000);
    return () => {
      clearInterval(timer);
      void supabase.removeChannel(ch);
    };
  }, [supabase, sessionId, load]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!userId || !body.trim() || busy) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase.from("cm_live_comments").insert({ session_id: sessionId, user_id: userId, body: body.trim().slice(0, 1000) });
    setBusy(false);
    if (error) return setError("Your comment didn't send. Please try again.");
    setBody("");
    void load();
  }

  const shown = list.filter((c) => !blockedIds.has(c.user_id));
  return (
    <div className="space-y-2">
      {shown.length > 0 && (
        <ul className="max-h-[320px] space-y-2 overflow-y-auto">
          {shown.map((c) => (
            <li key={c.id} className="flex items-start gap-2">
              <Avatar name={c.cm_profiles?.display_name} url={c.cm_profiles?.avatar_url} size={28} />
              <p className="min-w-0 flex-1 break-words text-[14px] text-[var(--cm-ink)]">
                <span className="font-semibold">{c.cm_profiles?.display_name || "Member"}</span> {c.body}
              </p>
              {c.user_id !== userId && (
                <button
                  type="button"
                  aria-label="Report comment"
                  onClick={() => setReport({ type: "profile", id: c.user_id, userId: c.user_id, userName: c.cm_profiles?.display_name, quote: c.body })}
                  className="rounded p-1 text-[var(--cm-faint)] hover:text-[var(--cm-ink)]"
                >
                  <Flag className="h-3.5 w-3.5" />
                </button>
              )}
              {(c.user_id === userId || isAdmin) && (
                <button
                  type="button"
                  aria-label="Delete comment"
                  onClick={async () => {
                    await supabase.from("cm_live_comments").delete().eq("id", c.id);
                    void load();
                  }}
                  className="rounded p-1 text-[var(--cm-faint)] hover:text-[var(--cm-ink)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <form onSubmit={send} className="flex gap-2">
        <Input value={body} onChange={(e) => setBody(e.target.value)} placeholder="Say something…" maxLength={1000} aria-label="Comment" />
        <Button type="submit" variant="gold" disabled={busy || !body.trim()}>
          Send
        </Button>
      </form>
      <ErrorNote>{error}</ErrorNote>
      {report && <ReportDialog target={report} onClose={() => setReport(null)} />}
    </div>
  );
}

// Admins only: the one button that starts a broadcast from here.
function GoLiveBar() {
  const [ready, setReady] = useState<boolean | null>(null);
  const check = useCallback(() => {
    void fetch("/api/community/live/studio", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { ready?: boolean } | null) => setReady(Boolean(d?.ready)))
      .catch(() => {});
  }, []);
  useEffect(() => {
    check();
    window.addEventListener(SETUP_SAVED, check);
    return () => window.removeEventListener(SETUP_SAVED, check);
  }, [check]);
  return (
    <div className="space-y-1">
      <Button variant="gold" disabled={!ready} onClick={() => window.dispatchEvent(new Event(GO_LIVE_EVENT))} className="w-full justify-center py-3 text-[17px]">
        <Radio className="h-5 w-5" /> Go live
      </Button>
      {ready === false && <p className="text-[13px] text-[var(--cm-muted)]">To switch this on, add the go-live link under Set up.</p>}
    </div>
  );
}

const SETUP_SAVED = "cm:live-setup-saved";

// Admins only: connect Cloudflare once, name the next broadcast.
function Setup({ configured, onSaved }: { configured: boolean | undefined; onSaved: () => void }) {
  const { supabase } = useCommunity();
  const [show, setShow] = useState(false);
  const [link, setLink] = useState("");
  const [liveLink, setLiveLink] = useState("");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const page = `${COLLECTIVE_BASE_URL}/community/live`;

  useEffect(() => {
    if (!show) return;
    void supabase
      .from("cm_live_room")
      .select("title")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data }: { data: { title: string | null } | null }) => setTitle(data?.title ?? ""));
  }, [show, supabase]);

  async function save() {
    setBusy(true);
    setError(null);
    setNote(null);
    const r = await fetch("/api/community/live", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ link: link || undefined, title }) });
    let d = await r.json().catch(() => ({}));
    let ok = r.ok;
    if (ok && liveLink.trim()) {
      const g = await fetch("/api/community/live/studio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "link", link: liveLink }) });
      d = await g.json().catch(() => ({}));
      ok = g.ok;
    }
    setBusy(false);
    if (!ok) return setError(d.error || "We couldn't save that. Please try again.");
    setNote(liveLink ? "Saved. Go live is ready." : link ? "Connected." : "Saved.");
    setLink("");
    setLiveLink("");
    window.dispatchEvent(new Event(SETUP_SAVED));
    onSaved();
  }

  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[14.5px] text-[var(--cm-ink)]">
          <span className="font-semibold">Live room</span>{" "}
          <span className="text-[var(--cm-muted)]">{configured === undefined ? "" : configured ? "is connected" : "is not connected yet"}</span>
        </p>
        <Button size="sm" variant="outline" onClick={() => setShow((v) => !v)}>
          {show ? "Close" : "Set up"}
        </Button>
      </div>
      {show && (
        <div className="mt-3 space-y-3">
          <div>
            <Label>Title of your next live</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Monday Anchor, live" maxLength={120} />
          </div>
          <div>
            <Label>{configured ? "New player link (only if it changed)" : "Player link from Cloudflare"}</Label>
            <Input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste the Embed code or HLS Manifest URL" />
          </div>
          <div>
            <Label>Go-live link from Cloudflare (WebRTC WHIP URL)</Label>
            <Input type="password" autoComplete="new-password" data-lpignore="true" value={liveLink} onChange={(e) => setLiveLink(e.target.value)} placeholder="Paste once. It stays private." />
          </div>
          <Button variant="gold" size="sm" onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </Button>
          {note && <p className="text-[13.5px] text-[var(--cm-ink)]">{note}</p>}
          <ErrorNote>{error}</ErrorNote>
          <div className="text-[13px] text-[var(--cm-muted)]">
            Using Zoom instead? Its &ldquo;live streaming page URL&rdquo; is:
            <span className="mt-1 flex flex-wrap items-center gap-2">
              <span className="break-all">{page}</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void navigator.clipboard.writeText(page).then(() => {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 2000);
                  })
                }
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy"}
              </Button>
            </span>
          </div>
        </div>
      )}
    </Card>
  );
}
