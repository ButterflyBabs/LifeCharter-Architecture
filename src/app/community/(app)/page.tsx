"use client";

// Home, top to bottom: member faces, a search box with "what should I do next?"
// shortcuts (Anchor, intention, next session, a win), then the share box,
// filters and feed, with a small "Explore LifeCharter" row inside it.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, CalendarDays, Check, Sparkles, Target, Anchor, Trophy } from "lucide-react";
import { useCommunity } from "@/lib/community/context";
import { eventWhenShort } from "@/lib/community/format";
import type { DiscoverCard, Post } from "@/lib/community/types";
import { upcomingEvents, type Session } from "@/lib/community/events";
import { Button, Card, Eyebrow } from "@/components/community/ui";
import { useFileUrl } from "@/lib/community/storage";
import { InstallBanner } from "@/components/community/InstallApp";
import { WelcomeStrip } from "@/components/community/WelcomeStrip";
import { MemberStrip } from "@/components/community/MemberStrip";
import { HomeFeed } from "@/components/community/HomeFeed";
import { JournalSheet } from "@/components/community/JournalSheet";
import { weekStartOf, type JournalEntry, type JournalFocus, type JournalKind } from "@/lib/community/journal";
import { useViewAs } from "@/lib/community/prefs";
import { toPlain } from "@/lib/community/mentions";
import { useIsNativeApp } from "@/lib/community/native";
import { CollectiveSearch } from "@/components/community/CollectiveSearch";
import { WhatYouMissed } from "@/components/community/MemberAi";

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function CommunityHomePage() {
  return (
    <Suspense>
      <CommunityHome />
    </Suspense>
  );
}

function CommunityHome() {
  const { supabase, userId, profile, spaces, channels, memberships, isMember, isAdmin, refresh } = useCommunity();
  const [anchor, setAnchor] = useState<Post | null>(null);
  const [nextSession, setNextSession] = useState<Session | null>(null);
  const [cards, setCards] = useState<DiscoverCard[]>([]);
  const [journal, setJournal] = useState<JournalEntry[]>([]);
  const [focus, setFocus] = useState<JournalFocus | null>(null);
  const [sheet, setSheet] = useState<{ kind: JournalKind; entry?: JournalEntry | null } | null>(null);
  const loadJournal = useCallback(async () => {
    if (!userId) return;
    const [{ data }, { data: fx }] = await Promise.all([
      supabase.from("cm_journal_entries").select("*").eq("user_id", userId).eq("week_start", weekStartOf()),
      supabase.from("cm_journal_focus").select("*").eq("user_id", userId).eq("status", "active").order("starts_on", { ascending: false }).limit(1).maybeSingle(),
    ]);
    setJournal((data as JournalEntry[]) ?? []);
    setFocus((fx as JournalFocus) ?? null);
  }, [supabase, userId]);
  useEffect(() => {
    void loadJournal();
  }, [loadJournal]);
  const myIntention = journal.find((e) => e.kind === "intention");
  const myWins = journal.filter((e) => e.kind === "win");

  const commons = spaces.find((s) => s.slug === "commons");
  const anchorChannel = commons && channels.find((c) => c.space_id === commons.id && c.slug === "alignment-anchor");
  const [viewAs] = useViewAs();
  // A super admin in "member view" sees Home as a free member would.
  const hiddenAdminOnly = isAdmin && viewAs === "member" ? new Set(memberships.filter((m) => m.joined_via === "admin" && !spaces.some((x) => x.id === m.space_id && (x.is_default || x.visibility === "public"))).map((m) => m.space_id)) : new Set<string>();
  const myPrograms = spaces.filter((s) => (s.section === "programs" || s.section === "alumni") && isMember(s.id) && !hiddenAdminOnly.has(s.id));
  const memberSpaceIds = memberships.map((m) => m.space_id).filter((id) => !hiddenAdminOnly.has(id));

  useEffect(() => {
    if (!userId) return;
    void (async () => {
      const [a, e, disc] = await Promise.all([
        anchorChannel
          ? supabase.from("cm_posts").select("*").eq("channel_id", anchorChannel.id).is("deleted_at", null).order("created_at", { ascending: false }).limit(1).maybeSingle()
          : Promise.resolve({ data: null }),
        upcomingEvents(supabase, { limit: 1, days: 120 }),
        supabase.from("cm_discover_cards").select("*").eq("active", true).order("sort_order"),
      ]);
      setAnchor((a.data as Post) ?? null);
      setNextSession(e[0] ?? null);
      setCards(((disc.data as DiscoverCard[]) ?? []).filter((c) => !c.space_id || !memberSpaceIds.includes(c.space_id)));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabase, userId, channels.length, memberships.length, viewAs]);

  const native = useIsNativeApp();
  // Once a member hides the welcome ("I'm settled"), it never shows again —
  // not even from an old ?welcome=1 link.
  const showWelcome = Boolean(profile && !profile.onboarded);
  const commonsSpace = spaces.find((s) => s.slug === "commons");

  // In the iPhone app, Explore only shows "message us" cards — never links to
  // outside sales pages (App Store rules on buying digital services).
  const shownCards = native ? cards.filter((c) => !c.cta_url || c.cta_url.startsWith("dm:")) : cards;
  const explore =
    shownCards.length > 0 ? (
      <section>
        <SectionTitle>Explore LifeCharter</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-3">
          {shownCards.map((c) => (
            <DiscoverTile key={c.id} card={c} />
          ))}
        </div>
      </section>
    ) : null;

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Home</h1>
      <MemberStrip />

      <Card className="p-3">
        <CollectiveSearch />
        <div className="mt-2.5 flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap">
          <Shortcut
            icon={<Anchor className="h-4 w-4" />}
            href={anchor ? `/community/post/${anchor.id}` : anchorChannel && commons ? `/community/s/${commons.slug}/${anchorChannel.slug}` : "/community"}
            label="This week's Anchor"
          />
          <Shortcut
            icon={<Target className="h-4 w-4" />}
            onClick={() => setSheet({ kind: "intention", entry: myIntention })}
            label={myIntention ? "Your intention" : "Set your intention"}
            done={!!myIntention}
          />
          <Shortcut
            icon={<CalendarDays className="h-4 w-4" />}
            href={nextSession ? `/community/events#${nextSession.event.id}` : "/community/events"}
            label={nextSession ? `Next: ${nextSession.event.title} · ${eventWhenShort(nextSession.start, nextSession.end)}` : "Upcoming sessions"}
          />
          <Shortcut
            icon={<Trophy className="h-4 w-4" />}
            onClick={() => setSheet({ kind: "win" })}
            label={myWins.length ? `Share a win (${myWins.length} this week)` : "Share a win"}
          />
        </div>
      </Card>

      {showWelcome && profile && (
        <WelcomeCard
          onDone={async () => {
            await supabase.from("cm_profiles").update({ onboarded: true }).eq("user_id", profile.user_id);
            await refresh();
            window.history.replaceState(null, "", "/community");
          }}
        />
      )}

      <InstallBanner />

      <WhatYouMissed />

      <WelcomeStrip />

      <HomeFeed spaces={[...(commonsSpace ? [commonsSpace] : []), ...myPrograms]} explore={explore} />

      {sheet && (
        <JournalSheet
          kind={sheet.kind}
          entry={sheet.entry}
          focus={focus}
          onClose={() => setSheet(null)}
          onSaved={() => {
            setSheet(null);
            void loadJournal();
          }}
        />
      )}
    </div>
  );
}

function Shortcut({ icon, label, href, onClick, done }: { icon: React.ReactNode; label: string; href?: string; onClick?: () => void; done?: boolean }) {
  const cls =
    "flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--cm-line-strong)] bg-[var(--cm-surface)] px-3.5 py-2 text-[13px] font-semibold text-[var(--cm-ink)] transition hover:border-[#D4AF63]";
  const inner = (
    <>
      <span className="text-[var(--cm-gold-text)]">{icon}</span>
      <span className="max-w-[240px] truncate">{label}</span>
      {done && <Check className="h-3.5 w-3.5 text-emerald-600" aria-label="Done" />}
    </>
  );
  return onClick ? (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  ) : (
    <Link href={href ?? "/community"} className={cls}>
      {inner}
    </Link>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 font-editorial text-[24px] font-semibold text-[var(--cm-ink)]">{children}</h2>;
}

// A card's link is either a web address, or "dm:" plus the note to start a
// private message to the founding admin with (e.g. "dm:I'd like to hear about…").
function DiscoverTile({ card }: { card: DiscoverCard }) {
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

function WelcomeCard({ onDone }: { onDone: () => void }) {
  const steps = [
    { href: "/community/profile", label: "Add a photo and a line about you" },
    { href: "/legal/community-guidelines", label: "Read the Community Guidelines — how we show up for each other" },
    { href: "/community/s/start-here/introductions", label: "Introduce yourself" },
    { href: "/community/profile#app", label: "Add the app to your phone & turn on notifications" },
  ];
  return (
    <Card className="border-[#E9D7A9] bg-gradient-to-br from-[var(--cm-fill)] to-[var(--cm-gold-soft)] p-5">
      <Eyebrow>Welcome to The LifeCharter Collective</Eyebrow>
      <p className="mt-1 font-editorial text-[24px] font-semibold text-[var(--cm-ink)]">Four small steps to settle in</p>
      <ol className="mt-3 space-y-2">
        {steps.map((s, i) => (
          <li key={s.href}>
            <Link href={s.href} className="flex items-center gap-3 rounded-xl bg-[var(--cm-surface)] px-3 py-2.5 text-[14.5px] text-[var(--cm-ink)] hover:bg-[var(--cm-surface)]">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--cm-navy)] text-[12px] font-bold text-[#E9D7A9]">{i + 1}</span>
              {s.label}
              <ArrowRight className="ml-auto h-4 w-4 text-[var(--cm-faint)]" />
            </Link>
          </li>
        ))}
      </ol>
      <div className="mt-3 flex justify-end">
        <Button variant="ghost" size="sm" onClick={onDone}>
          I&rsquo;m settled — hide this
        </Button>
      </div>
    </Card>
  );
}
