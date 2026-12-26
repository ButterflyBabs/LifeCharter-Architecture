"use client";

// Players for broadcasts sent from the Collective: the live picture, and the
// replay, which is a run of short recordings played one after another.
import { useCallback, useEffect, useRef, useState } from "react";
import { Maximize, Pause, Play, Volume2 } from "lucide-react";
import { useCommunity } from "@/lib/community/context";
import { watch, type Link } from "@/lib/community/webrtc";
import { Button } from "./ui";

export function LiveVideo({ url, title }: { url: string; title: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);
  const [showing, setShowing] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    let closed = false;
    let link: Link | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;
    // Reconnect if the picture never arrives or the connection drops.
    const again = (ms: number) => {
      if (closed || retry) return;
      retry = setTimeout(() => setRound((n) => n + 1), ms);
    };
    const el = video.current;
    const playing = () => {
      setShowing(true);
      if (retry) clearTimeout(retry);
      retry = null;
    };
    el?.addEventListener("playing", playing);
    setShowing(false);
    again(15_000);
    watch(url)
      .then((l) => {
        if (closed) return l.close();
        link = l;
        if (el) {
          el.srcObject = l.media;
          void el.play().catch(() => {});
        }
        l.pc.onconnectionstatechange = () => {
          if (["failed", "disconnected", "closed"].includes(l.pc.connectionState)) {
            if (retry) clearTimeout(retry);
            retry = null;
            again(4000);
          }
        };
      })
      .catch(() => {
        if (retry) clearTimeout(retry);
        retry = null;
        again(4000);
      });
    return () => {
      closed = true;
      if (retry) clearTimeout(retry);
      el?.removeEventListener("playing", playing);
      link?.close();
    };
  }, [url, round]);

  return (
    <div className="space-y-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
        <video ref={video} title={title} autoPlay muted={muted} playsInline controls className="absolute inset-0 h-full w-full object-contain" />
        {!showing && <p className="pointer-events-none absolute inset-0 grid place-items-center text-[14px] text-white">Connecting…</p>}
      </div>
      {muted && (
        <Button
          variant="gold"
          size="sm"
          onClick={() => {
            setMuted(false);
            if (video.current) {
              video.current.muted = false;
              void video.current.play().catch(() => {});
            }
          }}
        >
          <Volume2 className="h-4 w-4" /> Turn sound on
        </Button>
      )}
    </div>
  );
}

interface Stored {
  seq: number;
  path: string;
  seconds: number;
}

const clock = (s: number) => {
  const t = Math.max(0, Math.floor(s));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(t % 60).padStart(2, "0")}`;
};

export function ReplayVideo({ sessionId, title }: { sessionId: string; title: string }) {
  const { supabase } = useCommunity();
  const [parts, setParts] = useState<Stored[] | null>(null);
  const [index, setIndex] = useState(0);
  const [src, setSrc] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0); // seconds into the current part
  const [error, setError] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const files = useRef(new Map<number, Promise<string>>());
  const want = useRef<{ play: boolean; offset: number }>({ play: false, offset: 0 });

  const loadParts = useCallback(async () => {
    const { data } = await supabase.from("cm_live_parts").select("seq, path, seconds").eq("session_id", sessionId).order("seq");
    const list = ((data as Stored[]) ?? []).map((p) => ({ ...p, seconds: Number(p.seconds) }));
    setParts(list);
    return list;
  }, [supabase, sessionId]);
  useEffect(() => {
    void loadParts();
  }, [loadParts]);

  // Fetch a part (once) as a local file, so it starts at once and can be skipped through.
  const file = useCallback(
    (part: Stored) => {
      let got = files.current.get(part.seq);
      if (!got) {
        got = (async () => {
          const { data, error } = await supabase.storage.from("live-replays").createSignedUrl(part.path, 3600);
          if (error || !data) throw new Error("no link");
          const res = await fetch(data.signedUrl);
          if (!res.ok) throw new Error("no file");
          return URL.createObjectURL(await res.blob());
        })();
        got.catch(() => files.current.delete(part.seq));
        files.current.set(part.seq, got);
      }
      return got;
    },
    [supabase]
  );
  useEffect(() => {
    const kept = files.current;
    return () => kept.forEach((p) => void p.then((u) => URL.revokeObjectURL(u)).catch(() => {}));
  }, []);

  const part = parts?.[index];
  useEffect(() => {
    if (!part) return;
    let stale = false;
    setError(false);
    file(part)
      .then((u) => {
        if (stale) return;
        setSrc(u);
        // Have the next one ready.
        const next = parts?.[index + 1];
        if (next) void file(next).catch(() => {});
        // Let go of parts well behind or ahead.
        files.current.forEach((p, seq) => {
          if (parts && Math.abs(parts.findIndex((x) => x.seq === seq) - index) > 2) {
            void p.then((url) => URL.revokeObjectURL(url)).catch(() => {});
            files.current.delete(seq);
          }
        });
      })
      .catch(() => !stale && setError(true));
    return () => {
      stale = true;
    };
  }, [part?.seq, file]);

  const total = parts?.reduce((n, p) => n + p.seconds, 0) ?? 0;
  const before = parts?.slice(0, index).reduce((n, p) => n + p.seconds, 0) ?? 0;
  const now = Math.min(total, before + at);

  async function ended() {
    let list = parts ?? [];
    if (index + 1 >= list.length) list = await loadParts(); // it may still have been uploading
    want.current = { play: index + 1 < list.length, offset: 0 };
    if (index + 1 < list.length) {
      setAt(0);
      setIndex(index + 1);
    } else setPlaying(false);
  }

  function toggle() {
    const v = video.current;
    if (!v) return;
    if (!v.paused) return v.pause();
    if (parts && index === parts.length - 1 && v.ended) return seek(0, true);
    want.current.play = true;
    void v.play().catch(() => {});
  }

  function seek(to: number, play = playing) {
    if (!parts) return;
    let i = 0;
    let start = 0;
    while (i < parts.length - 1 && start + parts[i].seconds <= to) start += parts[i++].seconds;
    const offset = Math.max(0, to - start);
    setAt(offset);
    want.current = { play, offset };
    if (i !== index) return setIndex(i);
    const v = video.current;
    if (!v) return;
    v.currentTime = offset;
    if (play) void v.play().catch(() => {});
  }

  if (parts && !parts.length) return <p className="text-[14px] text-[var(--cm-muted)]">No recording was saved for this session.</p>;

  return (
    <div ref={box} className="space-y-2 rounded-xl">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
        <video
          ref={video}
          src={src ?? undefined}
          title={title}
          playsInline
          onClick={toggle}
          onPlay={() => setPlaying(true)}
          onPause={(e) => !e.currentTarget.ended && setPlaying(false)}
          onTimeUpdate={(e) => setAt(e.currentTarget.currentTime)}
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            if (want.current.offset) v.currentTime = want.current.offset;
            want.current.offset = 0;
            if (want.current.play) void v.play().catch(() => setPlaying(false));
          }}
          onEnded={() => void ended()}
          className="absolute inset-0 h-full w-full object-contain"
        />
        {!src && !error && <p className="pointer-events-none absolute inset-0 grid place-items-center text-[14px] text-white">Loading…</p>}
      </div>
      {error && <p className="text-[13.5px] text-[#B3261E]">This part of the replay didn&rsquo;t load. Close it and try again.</p>}
      <div className="flex items-center gap-2">
        <button type="button" onClick={toggle} aria-label={playing ? "Pause" : "Play"} className="rounded-lg p-2 text-[var(--cm-ink)] hover:bg-black/5">
          {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
        </button>
        <input type="range" min={0} max={Math.max(1, Math.floor(total))} step={1} value={Math.floor(now)} onChange={(e) => seek(Number(e.target.value))} aria-label="Position in replay" className="min-w-0 flex-1" />
        <span className="text-[12.5px] tabular-nums text-[var(--cm-muted)]">
          {clock(now)} / {clock(total)}
        </span>
        <button
          type="button"
          onClick={() => {
            const el = box.current;
            if (el?.requestFullscreen) void el.requestFullscreen().catch(() => {});
            else (video.current as unknown as { webkitEnterFullscreen?: () => void })?.webkitEnterFullscreen?.();
          }}
          aria-label="Full screen"
          className="rounded-lg p-2 text-[var(--cm-ink)] hover:bg-black/5"
        >
          <Maximize className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
