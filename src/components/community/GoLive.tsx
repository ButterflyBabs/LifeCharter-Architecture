"use client";

// The host's screen for going live from inside the Collective. It sits over the
// whole app (and lives in the app frame) so a stray click can't end a broadcast.
import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Mic, MicOff, MonitorUp, Radio, Square, X } from "lucide-react";
import { useCommunity } from "@/lib/community/context";
import { publish } from "@/lib/community/webrtc";
import { PartRecorder, UploadQueue, partPath, type Part } from "@/lib/community/liveRecorder";
import { Comments } from "./LiveRoom";
import { Button, ErrorNote, Input, Label } from "./ui";

export const GO_LIVE_EVENT = "cm:go-live";

type Phase = "starting" | "ready" | "connecting" | "live" | "saving" | "done" | "unavailable";

const clock = (s: number) => {
  const t = Math.floor(s);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  return `${h ? `${h}:${String(m).padStart(2, "0")}` : m}:${String(t % 60).padStart(2, "0")}`;
};

async function studio<T>(body: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/community/live/studio", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data as T;
}

export function GoLiveStudio({ onClose }: { onClose: () => void }) {
  const { supabase } = useCommunity();
  const [phase, setPhase] = useState<Phase>("starting");
  const [title, setTitle] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [upload, setUpload] = useState({ saved: 0, left: 0, failed: false });
  const [copies, setCopies] = useState<{ name: string; url: string }[]>([]);
  const [round, setRound] = useState(0);

  const video = useRef<HTMLVideoElement>(null);
  const camera = useRef<MediaStream | null>(null);
  const screen = useRef<MediaStream | null>(null);
  const link = useRef<Awaited<ReturnType<typeof publish>> | null>(null);
  const recorder = useRef<PartRecorder | null>(null);
  const queue = useRef<UploadQueue | null>(null);
  const session = useRef<string | null>(null);
  const gone = useRef(false);

  const show = (stream: MediaStream) => {
    if (video.current) video.current.srcObject = stream;
  };
  const allOff = useCallback(() => {
    camera.current?.getTracks().forEach((t) => t.stop());
    screen.current?.getTracks().forEach((t) => t.stop());
    camera.current = screen.current = null;
  }, []);

  useEffect(() => {
    gone.current = false;
    void fetch("/api/community/live/studio", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { title?: string }) => setTitle((t) => t || d.title || ""))
      .catch(() => {});
    return () => {
      gone.current = true;
      link.current?.close();
      void recorder.current?.stop();
      allOff();
    };
  }, [allOff]);

  // Camera and microphone on, for the preview.
  useEffect(() => {
    let cancelled = false;
    setPhase("starting");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined" || typeof RTCPeerConnection === "undefined") {
      setError("This device can't go live from the page. Try Chrome or Safari on your computer.");
      return setPhase("unavailable");
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true })
      .then((s) => {
        if (cancelled || gone.current) return s.getTracks().forEach((t) => t.stop());
        camera.current = s;
        show(s);
        setError(null);
        setPhase("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setError("We couldn't use your camera and microphone. Allow them for this site, then try again.");
        setPhase("unavailable");
      });
    return () => {
      cancelled = true;
    };
  }, [round]);

  async function sendPart(part: Part) {
    const id = session.current!;
    const path = partPath(id, part);
    const up = await supabase.storage.from("live-replays").upload(path, part.blob, { contentType: part.blob.type, upsert: true });
    if (up.error) throw up.error;
    const row = await supabase.from("cm_live_parts").upsert({ session_id: id, seq: part.seq, path, seconds: Math.round(part.seconds * 10) / 10, bytes: part.blob.size });
    if (row.error) throw row.error;
  }

  const progress = () => {
    const q = queue.current;
    if (q && !gone.current) setUpload({ saved: q.saved, left: q.pending.length, failed: q.failed });
  };

  async function start() {
    if (!camera.current) return;
    setError(null);
    setPhase("connecting");
    try {
      const { publishUrl } = await studio<{ publishUrl: string }>({ action: "open" });
      link.current = await publish(publishUrl, camera.current);
      if (gone.current) return link.current.close();
      const { id } = await studio<{ id: string }>({ action: "start", title });
      session.current = id;
      setSessionId(id);
      queue.current = new UploadQueue(sendPart, progress);
      recorder.current = new PartRecorder((part) => queue.current?.add(part));
      recorder.current.use(camera.current);
      setSeconds(0);
      setPhase("live");
    } catch (e) {
      link.current?.close();
      link.current = null;
      setError(`We couldn't start the broadcast. ${e instanceof Error ? e.message : ""}`.trim());
      setPhase("ready");
    }
  }

  async function finishSaving() {
    const all = await queue.current!.drain();
    if (gone.current) return;
    if (all) return setPhase("done");
    // Keep a way to hold on to whatever would not upload.
    setCopies(queue.current!.pending.map((p) => ({ name: partPath("replay", p).replace("/", "-"), url: URL.createObjectURL(p.blob) })));
  }

  async function end() {
    setPhase("saving");
    link.current?.close();
    link.current = null;
    await recorder.current?.stop();
    allOff();
    if (video.current) video.current.srcObject = null;
    await studio({ action: "end", id: session.current }).catch(() => {});
    if (queue.current?.failed) queue.current.retry();
    void finishSaving();
  }

  async function backToCamera() {
    const track = camera.current?.getVideoTracks()[0];
    if (!track || !camera.current) return;
    await link.current?.replaceVideo(track);
    recorder.current?.use(camera.current);
    show(camera.current);
    screen.current?.getTracks().forEach((t) => t.stop());
    screen.current = null;
    setSharing(false);
  }

  async function shareScreen() {
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: { width: { max: 1920 }, height: { max: 1080 }, frameRate: { max: 30 } }, audio: false });
      const track = s.getVideoTracks()[0];
      const voice = camera.current?.getAudioTracks()[0];
      if (!track || !voice || !link.current) return s.getTracks().forEach((t) => t.stop());
      screen.current = s;
      const mixed = new MediaStream([track, voice]);
      await link.current.replaceVideo(track);
      recorder.current?.use(mixed);
      show(mixed);
      setSharing(true);
      // The browser's own "Stop sharing" button brings the camera back.
      track.onended = () => void backToCamera();
    } catch {
      /* she closed the picker */
    }
  }

  function toggleMic() {
    const track = camera.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setMuted(!track.enabled);
  }

  // While on air: count time, tell the server we're still here, keep the computer awake.
  useEffect(() => {
    if (phase !== "live") return;
    const began = Date.now();
    const tick = setInterval(() => setSeconds((Date.now() - began) / 1000), 500);
    const beat = setInterval(() => {
      void studio({ action: "beat", id: session.current }).catch(() => {});
      if (queue.current?.failed) queue.current.retry();
    }, 10_000);
    const pc = link.current?.pc;
    const watchLink = () => {
      if (pc && (pc.connectionState === "failed" || pc.connectionState === "closed")) setError("The live connection dropped. Press End broadcast (your replay is kept), then go live again.");
    };
    pc?.addEventListener("connectionstatechange", watchLink);
    let lock: { release: () => Promise<void> } | null = null;
    const awake = () => {
      const wl = (navigator as unknown as { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock;
      if (document.visibilityState === "visible") void wl?.request("screen").then((l) => (lock = l)).catch(() => {});
    };
    awake();
    document.addEventListener("visibilitychange", awake);
    return () => {
      clearInterval(tick);
      clearInterval(beat);
      pc?.removeEventListener("connectionstatechange", watchLink);
      document.removeEventListener("visibilitychange", awake);
      void lock?.release().catch(() => {});
    };
  }, [phase]);

  // Warn before leaving while live or still saving; if she leaves anyway, take the broadcast off air.
  const busy = phase === "live" || phase === "saving" || phase === "connecting";
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const left = () => {
      if (session.current) void fetch("/api/community/live/studio", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "end", id: session.current }) });
    };
    window.addEventListener("beforeunload", warn);
    window.addEventListener("pagehide", left);
    return () => {
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("pagehide", left);
    };
  }, [busy]);

  const onCamera = phase === "starting" || phase === "ready" || phase === "connecting" || phase === "live";

  return (
    <div role="dialog" aria-modal="true" aria-label="Go live" className="fixed inset-0 z-[60] overflow-y-auto bg-[var(--cm-ground)]">
      <div className="mx-auto max-w-3xl space-y-3 px-4 py-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-editorial text-[24px] font-semibold text-[var(--cm-ink)]">{phase === "live" ? "You're live" : "Go live"}</h2>
          {(phase === "starting" || phase === "ready" || phase === "unavailable" || phase === "done") && (
            <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-[var(--cm-muted)] hover:bg-black/5">
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {onCamera && (
          <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
            {/* Fitted, never cropped. The camera preview is mirrored; members see it the right way round. */}
            <video ref={video} autoPlay muted playsInline className="h-full w-full object-contain" style={sharing ? undefined : { transform: "scaleX(-1)" }} />
            {phase === "live" && (
              <span className="absolute left-2 top-2 rounded-full bg-[#B3261E] px-2.5 py-1 text-[13px] font-bold text-white">● LIVE {clock(seconds)}</span>
            )}
          </div>
        )}

        {(phase === "ready" || phase === "connecting" || phase === "starting") && (
          <>
            <div>
              <Label>Title</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Monday Anchor, live" maxLength={120} />
            </div>
            <Button variant="gold" onClick={start} disabled={phase !== "ready"} className="w-full justify-center py-3 text-[17px]">
              <Radio className="h-5 w-5" /> {phase === "connecting" ? "Connecting…" : phase === "starting" ? "Starting your camera…" : "Start broadcasting"}
            </Button>
            <p className="text-[13px] text-[var(--cm-muted)]">Members see you as soon as you press Start. The replay saves as you go.</p>
          </>
        )}

        {phase === "live" && (
          <>
            <div className="flex flex-wrap gap-2">
              <Button variant="gold" onClick={() => void end()} className="py-3 text-[16px]">
                <Square className="h-4 w-4 fill-current" /> End broadcast
              </Button>
              <Button variant="outline" onClick={() => void (sharing ? backToCamera() : shareScreen())}>
                {sharing ? <Camera className="h-4 w-4" /> : <MonitorUp className="h-4 w-4" />} {sharing ? "Back to my camera" : "Share my screen"}
              </Button>
              <Button variant="outline" onClick={toggleMic}>
                {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />} {muted ? "Turn mic on" : "Mute mic"}
              </Button>
            </div>
            <p className="text-[13px] text-[var(--cm-muted)]" aria-live="polite">
              {upload.failed ? "The replay is having trouble uploading. It keeps trying." : upload.saved ? `Replay saved up to ${clock(upload.saved)}.` : "Your replay saves every half minute."}
            </p>
            {sessionId && <Comments sessionId={sessionId} />}
          </>
        )}

        {phase === "saving" && (
          <div className="space-y-3 text-[15px] text-[var(--cm-ink)]">
            {upload.failed ? (
              <>
                <p>Part of your replay didn&rsquo;t upload. Check your internet, then try again.</p>
                <Button
                  variant="gold"
                  onClick={() => {
                    setCopies([]);
                    queue.current?.retry();
                    void finishSaving();
                  }}
                >
                  Try again
                </Button>
                {copies.map((c) => (
                  <a key={c.url} href={c.url} download={c.name} className="block text-[14px] font-semibold underline">
                    Keep a copy: {c.name}
                  </a>
                ))}
                <button type="button" onClick={onClose} className="block text-[13px] text-[var(--cm-muted)] underline">
                  Close and give up on the missing part
                </button>
              </>
            ) : (
              <p aria-live="polite">Saving your replay. Keep this page open{upload.left ? ` (${upload.left} left)` : ""}…</p>
            )}
          </div>
        )}

        {phase === "done" && (
          <div className="space-y-3 text-[15px] text-[var(--cm-ink)]">
            <p>All done. Your replay is on the Live page.</p>
            <Button variant="gold" onClick={onClose}>
              Close
            </Button>
          </div>
        )}

        {phase === "unavailable" && (
          <Button variant="outline" onClick={() => setRound((n) => n + 1)}>
            Try the camera again
          </Button>
        )}
        <ErrorNote>{error}</ErrorNote>
      </div>
    </div>
  );
}
