"use client";

// Record a short video with the camera and add it to a post.
import { useEffect, useRef, useState } from "react";
import { Circle, Square, SwitchCamera, Video } from "lucide-react";
import { MAX_FILE_BYTES } from "@/lib/community/media";
import { Button, Modal } from "./ui";
import type { MediaDraft } from "./Media";

const MAX_SECONDS = 180;
const STOP_AT_BYTES = MAX_FILE_BYTES - 3 * 1024 * 1024; // stop safely under the upload limit
// MP4 first: it plays on every phone, iPhones included.
const TYPES = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp8,opus", "video/webm"];
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function RecordVideoButton({ draft }: { draft: MediaDraft }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[13px] font-semibold text-[var(--cm-ink)] transition hover:bg-[var(--cm-ink-tint)]"
      >
        <Video className="h-4 w-4 text-[var(--cm-gold-text)]" /> Record video
      </button>
      {open && (
        <Recorder
          onClose={() => setOpen(false)}
          onUse={(file) => {
            draft.add([file]);
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

function Recorder({ onClose, onUse }: { onClose: () => void; onUse: (file: File) => void }) {
  const [phase, setPhase] = useState<"starting" | "ready" | "recording" | "review" | "unavailable">("starting");
  const [seconds, setSeconds] = useState(0);
  const [take, setTake] = useState<{ file: File; url: string } | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [cameras, setCameras] = useState(1);
  const [round, setRound] = useState(0); // "Record again" turns the camera back on
  const [problem, setProblem] = useState("");
  const live = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const gone = useRef(false);
  const urlRef = useRef<string | null>(null);
  urlRef.current = take?.url ?? null;

  const cameraOff = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
  };

  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      if (rec.current?.state === "recording") rec.current.stop();
      cameraOff();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setPhase("starting");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setProblem("This device can't record in the page.");
      setPhase("unavailable");
      return;
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true })
      .then((s) => {
        if (cancelled) return s.getTracks().forEach((t) => t.stop());
        stream.current = s;
        if (live.current) live.current.srcObject = s;
        setPhase("ready");
        void navigator.mediaDevices.enumerateDevices().then((d) => setCameras(d.filter((x) => x.kind === "videoinput").length));
      })
      .catch(() => {
        if (cancelled) return;
        setProblem("We couldn't use your camera and microphone. Allow them for this site, then try again.");
        setPhase("unavailable");
      });
    return () => {
      cancelled = true;
      cameraOff();
    };
  }, [facing, round]);

  // Count the seconds while recording, and stop at the limit.
  useEffect(() => {
    if (phase !== "recording") return;
    const began = Date.now();
    const t = setInterval(() => {
      const s = Math.floor((Date.now() - began) / 1000);
      setSeconds(s);
      if (s >= MAX_SECONDS) stop();
    }, 250);
    return () => clearInterval(t);
  }, [phase]);

  function start() {
    if (!stream.current) return;
    const mimeType = TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const r = new MediaRecorder(stream.current, { mimeType, videoBitsPerSecond: 2_000_000, audioBitsPerSecond: 96_000 });
    const chunks: Blob[] = [];
    let bytes = 0;
    r.ondataavailable = (e) => {
      chunks.push(e.data);
      bytes += e.data.size;
      if (bytes > STOP_AT_BYTES) stop();
    };
    r.onstop = () => {
      if (gone.current) return;
      const type = (r.mimeType || mimeType || "video/webm").split(";")[0];
      const stamp = new Date().toISOString().slice(0, 16).replace(/[T:]/g, "-");
      const file = new File(chunks, `video-${stamp}.${type === "video/mp4" ? "mp4" : "webm"}`, { type });
      cameraOff();
      setTake({ file, url: URL.createObjectURL(file) });
      setPhase("review");
    };
    rec.current = r;
    setSeconds(0);
    setPhase("recording");
    r.start(1000);
  }

  function stop() {
    if (rec.current?.state === "recording") rec.current.stop();
  }

  function again() {
    if (take) URL.revokeObjectURL(take.url);
    setTake(null);
    setRound((n) => n + 1);
  }

  // Closing mid-recording stops and keeps the take; closing a take asks first.
  function close() {
    if (phase === "recording") return stop();
    if (phase === "review" && !window.confirm("Discard this video?")) return;
    onClose();
  }

  return (
    <Modal open onClose={close} title="Record a video">
      <div className="space-y-3">
        {phase === "unavailable" ? (
          <>
            <p className="text-[14.5px] text-[var(--cm-muted-2)]">{problem}</p>
            <label className="block text-[13.5px] font-semibold text-[var(--cm-ink)]">
              Or record with your device and choose the video:
              <input
                type="file"
                accept="video/*"
                capture="user"
                className="mt-2 block w-full text-[13px]"
                onChange={(e) => e.target.files?.[0] && onUse(e.target.files[0])}
              />
            </label>
            <Button variant="outline" onClick={() => setRound((n) => n + 1)}>
              Try the camera again
            </Button>
          </>
        ) : (
          <>
            <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
              {phase === "review" && take ? (
                <video key="take" src={take.url} controls playsInline className="h-full w-full object-contain" />
              ) : (
                <video key="live" ref={live} autoPlay muted playsInline className="h-full w-full object-contain" style={facing === "user" ? { transform: "scaleX(-1)" } : undefined} />
              )}
              {phase === "recording" && (
                <span className="absolute left-2 top-2 rounded-full bg-[#B3261E] px-2.5 py-1 text-[13px] font-semibold text-white">
                  ● {clock(seconds)} of {clock(MAX_SECONDS)}
                </span>
              )}
            </div>
            <p className="text-[13px] text-[var(--cm-muted)]">
              {phase === "starting" ? "Starting your camera…" : phase === "review" ? "Watch it back, then use it or record again." : "Up to 3 minutes. Nothing is shared until you post."}
            </p>
            <div className="flex flex-wrap gap-2">
              {phase === "review" && take ? (
                <>
                  <Button variant="gold" onClick={() => onUse(take.file)}>
                    Use this video
                  </Button>
                  <Button variant="outline" onClick={again}>
                    Record again
                  </Button>
                </>
              ) : phase === "recording" ? (
                <Button variant="gold" onClick={stop}>
                  <Square className="h-4 w-4 fill-current" /> Stop
                </Button>
              ) : (
                <>
                  <Button variant="gold" onClick={start} disabled={phase !== "ready"}>
                    <Circle className="h-4 w-4 fill-current" /> Start recording
                  </Button>
                  {cameras > 1 && (
                    <Button variant="outline" onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))} disabled={phase !== "ready"}>
                      <SwitchCamera className="h-4 w-4" /> Switch camera
                    </Button>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
