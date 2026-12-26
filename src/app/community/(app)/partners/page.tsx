"use client";

// Partners: the member's own affiliate page from the Command Suite.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Mail } from "lucide-react";
import { useCommunity } from "@/lib/community/context";
import { useIsNativeApp } from "@/lib/community/native";
import { Button, Card, EmptyState, ErrorNote, Heading, PageLoading } from "@/components/community/ui";

interface Partnership {
  id: string;
  business: string;
  status: string;
  link: string;
  links: { id: string; product: string; status: string; link: string }[];
}

export default function PartnersPage() {
  const { supabase, isAdmin } = useCommunity();
  const native = useIsNativeApp();
  const [list, setList] = useState<Partnership[] | null>(null);
  const [suite, setSuite] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mail, setMail] = useState<"idle" | "sending" | "sent">("idle");

  useEffect(() => {
    void fetch("/api/community/affiliate", { cache: "no-store" })
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || "Couldn't load your affiliate page.");
        setList(d.partnerships ?? []);
      })
      .catch((e: Error) => {
        setError(e.message);
        setList([]);
      });
    void supabase.rpc("cm_my_apps").then(({ data }: { data: { suite?: boolean } | null }) => setSuite(Boolean(data?.suite)));
  }, [supabase]);

  async function emailMe() {
    setMail("sending");
    setError(null);
    const r = await fetch("/api/community/affiliate", { method: "POST" });
    if (r.ok) return setMail("sent");
    setMail("idle");
    setError((await r.json().catch(() => ({}))).error || "We couldn't send the email just now.");
  }

  const header = <Heading sub="Your own affiliate links: share them and you are credited.">Partners</Heading>;
  // The iPhone app never shows links to sales pages (App Store rules).
  if (native)
    return (
      <div>
        {header}
        <EmptyState icon="🤝" title="Open Partners on the web">
          Your affiliate links are on the Collective website.
        </EmptyState>
      </div>
    );

  return (
    <div className="space-y-4">
      {header}
      {isAdmin && (
        <a href="https://lccommandsuite.com/affiliates" className="inline-block">
          <Button variant="outline" size="sm">
            <ExternalLink className="h-4 w-4" /> Manage all affiliates
          </Button>
        </a>
      )}
      <ErrorNote>{error}</ErrorNote>
      {list === null ? (
        <PageLoading />
      ) : list.length === 0 ? (
        !error &&
        (isAdmin ? (
          <Card className="p-4 text-[14.5px] text-[var(--cm-muted-2)]">
            Each member sees their own affiliate links here. You run the program, so manage everyone&rsquo;s links with the button above.
          </Card>
        ) : (
          <EmptyState icon="🤝" title="You don't have an affiliate page yet">
            <Link href="/community/support" className="font-semibold text-[var(--cm-gold-text)] underline underline-offset-2">
              Send us a message
            </Link>{" "}
            and we will help.
          </EmptyState>
        ))
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {suite && (
              <a href="https://lccommandsuite.com/affiliates?tab=partner">
                <Button variant="gold">
                  <ExternalLink className="h-4 w-4" /> Open my affiliate page
                </Button>
              </a>
            )}
            <Button variant="outline" onClick={emailMe} disabled={mail !== "idle"}>
              <Mail className="h-4 w-4" /> {mail === "sent" ? "Sent. Check your email" : mail === "sending" ? "Sending…" : "Email me my private report link"}
            </Button>
          </div>
          {list.map((p) => (
            <Card key={p.id} className="p-4">
              <p className="font-editorial text-[21px] font-semibold text-[var(--cm-ink)]">{p.business}</p>
              {p.status !== "active" && <p className="text-[13px] text-[var(--cm-muted)]">Paused right now.</p>}
              <ul className="mt-2 divide-y divide-[var(--cm-line-soft)]">
                <LinkRow name="Your main link" link={p.link} />
                {p.links.map((l) => (
                  <LinkRow key={l.id} name={l.status === "paused" ? `${l.product} (paused)` : l.product} link={l.link} />
                ))}
              </ul>
            </Card>
          ))}
        </>
      )}
    </div>
  );
}

function LinkRow({ name, link }: { name: string; link: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2.5">
      <span className="min-w-0">
        <span className="block text-[14.5px] font-semibold text-[var(--cm-ink)]">{name}</span>
        <span className="block break-all text-[12.5px] text-[var(--cm-muted)]">{link}</span>
      </span>
      <Button
        size="sm"
        variant="outline"
        onClick={() =>
          void navigator.clipboard.writeText(link).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          })
        }
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} {copied ? "Copied" : "Copy"}
      </Button>
    </li>
  );
}
