"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";

interface Status { allowed: boolean; ready?: boolean; linked?: boolean; botName?: string | null; botUsername?: string | null }

// The owner's private Telegram bot. The server answers "allowed: false" for everyone else, and nothing shows.
export default function TelegramCard() {
  const [s, setS] = useState<Status | null>(null);
  const [link, setLink] = useState<{ url: string; minutes: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    const d = (await fetch("/api/telegram", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).catch(() => null)) as Status | null;
    if (!d) return;
    setS(d);
    if (d.linked) setLink(null);
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  // While waiting for her to press Start in Telegram, keep checking so the card turns to Connected by itself.
  useEffect(() => {
    if (!link) return;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [link, load]);

  if (!s?.allowed) return null;

  const act = async (method: "POST" | "DELETE") => {
    setBusy(true);
    setErr("");
    const res = await fetch("/api/telegram", { method }).catch(() => null);
    const d = await res?.json().catch(() => null);
    if (!res?.ok) setErr(d?.error || "That didn't work. Please try again.");
    else {
      setLink(method === "POST" ? d : null);
      await load();
    }
    setBusy(false);
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center gap-2">
          <h3 className="font-semibold text-[#1a2b4a] dark:text-[#F8F5F0]">Telegram</h3>
          {s.linked ? (
            <span className="inline-flex items-center gap-1 text-xs text-green-700 dark:text-green-400"><CheckCircle className="w-3.5 h-3.5" /> Connected</span>
          ) : (
            <span className="text-xs text-[#6b5d4f] dark:text-[#b8a898]">Not connected</span>
          )}
        </div>
        <p className="text-sm text-[#6b5d4f] dark:text-[#b8a898] mt-1">
          Talk to {s.botName || "your assistant"} in Telegram. Only your Telegram account gets answers, and nothing runs until you tap Approve.
          It can see your whole account and do everything your in-app assistant can. Telegram chats are not end-to-end encrypted.
        </p>
        <div aria-live="polite">
          {link && (
            <p className="mt-4 text-sm text-[#1a2b4a] dark:text-[#F8F5F0]">
              <a href={link.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Open Telegram and press Start</a>
              {" "}to finish. This link works once, for {link.minutes} minutes. Don&apos;t share it.
            </p>
          )}
          {err && <p className="mt-4 text-sm text-red-700 dark:text-red-400">{err}</p>}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {s.linked ? (
            <>
              <a href={`https://t.me/${s.botUsername}`} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold underline text-[#1a2b4a] dark:text-[#F8F5F0]">Open the chat</a>
              <Button type="button" variant="outline" onClick={() => act("DELETE")} disabled={busy}>Disconnect</Button>
            </>
          ) : (
            <Button type="button" onClick={() => act("POST")} disabled={busy || !s.ready}>{busy ? "Connecting…" : link ? "Get a new link" : "Connect Telegram"}</Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
