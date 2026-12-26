"use client";

// One admin-written card: an "Explore LifeCharter" card on Home, or an offer
// on the Partners page.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Sparkles } from "lucide-react";
import { useCommunity } from "@/lib/community/context";
import { useFileUrl } from "@/lib/community/storage";
import type { DiscoverCard } from "@/lib/community/types";
import { Card } from "./ui";

export function DiscoverTile({ card }: { card: DiscoverCard }) {
  const { supabase, userId } = useCommunity();
  const router = useRouter();
  const img = useFileUrl(card.image_url);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const dm = card.cta_url?.startsWith("dm:") ? card.cta_url.slice(3).trim() : null;

  async function openMessage() {
    setBusy(true);
    setNote(null);
    const { data: admins } = await supabase.from("cm_admins").select("user_id").order("created_at").limit(1);
    const adminId = (admins as { user_id: string }[] | null)?.[0]?.user_id;
    if (!adminId || adminId === userId) {
      setBusy(false);
      return setNote("Members who tap this start a message to you with this note.");
    }
    const { data, error } = await supabase.rpc("cm_start_dm", { p_other: adminId });
    setBusy(false);
    if (error || !data) return setNote("Couldn't open a message just now — please try again.");
    router.push(`/community/messages/${data}${dm ? `?draft=${encodeURIComponent(dm)}` : ""}`);
  }

  return (
    <Card className="flex h-full flex-col overflow-hidden">
      {img ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img} alt="" className="h-28 w-full object-cover" />
      ) : (
        <div className="flex h-20 items-center justify-center bg-gradient-to-br from-[var(--cm-gold-soft)] to-[var(--cm-gold-soft)] text-[var(--cm-gold-text)]">
          <Sparkles className="h-6 w-6" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-4">
        <p className="font-editorial text-[19px] font-semibold leading-snug text-[var(--cm-ink)]">{card.title}</p>
        {card.blurb && <p className="mt-1 text-[13.5px] text-[var(--cm-muted-2)]">{card.blurb}</p>}
        {card.teaser && <p className="mt-2 font-editorial text-[14.5px] italic text-[var(--cm-muted-2)]">{card.teaser}</p>}
        {dm !== null ? (
          <button onClick={openMessage} disabled={busy} className="mt-auto pt-3 text-left text-[13.5px] font-semibold text-[var(--cm-gold-text)] hover:underline disabled:opacity-60">
            {busy ? "Opening…" : `${card.cta_label} →`}
          </button>
        ) : (
          card.cta_url && (
            <a href={card.cta_url} target="_blank" rel="noopener noreferrer" className="mt-auto pt-3 text-[13.5px] font-semibold text-[var(--cm-gold-text)] hover:underline">
              {card.cta_label} →
            </a>
          )
        )}
        {note && <p className="mt-1 text-[12px] text-[var(--cm-muted)]">{note}</p>}
      </div>
    </Card>
  );
}
