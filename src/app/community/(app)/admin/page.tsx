"use client";

// Super-admin console for the Collective: invite links & codes, spaces and
// their channels, "Explore LifeCharter" discover cards, and the member list.
import Link from "next/link";
import { collectiveDisplayHost } from "@/lib/collective";
import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Plus, RefreshCw, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCommunity, useProfiles } from "@/lib/community/context";
import { timeAgo } from "@/lib/community/format";
import { SECTION_LABELS, type Channel, type DiscoverCard, type Profile, type Space, type SpaceSection } from "@/lib/community/types";
import { Avatar, Badge, Button, Card, EmptyState, ErrorNote, Heading, Input, Label, Modal, PageLoading, TextArea } from "@/components/community/ui";
import { SpaceBrandingEditor, SpaceLogo } from "@/components/community/SpaceBranding";
import { EngagementDashboard } from "@/components/community/admin/EngagementDashboard";
import { PurchaseAccess } from "@/components/community/admin/PurchaseAccess";

type Tab = "engagement" | "purchases" | "reports" | "invites" | "requests" | "welcome" | "spaces" | "discover" | "members";

function newCode() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const buf = new Uint32Array(8);
  crypto.getRandomValues(buf);
  return Array.from(buf, (n) => abc[n % abc.length]).join("");
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48);
}

export default function AdminPage() {
  const { isAdmin, loading, spaces, memberships } = useCommunity();
  const [tab, setTab] = useState<Tab>("invites");
  // Report notifications link to ?tab=reports.
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "reports" || t === "requests" || t === "members" || t === "engagement" || t === "purchases" || t === "discover") setTab(t);
  }, []);
  if (loading) return <PageLoading />;
  if (!isAdmin) {
    // Channel admins and moderators get their own channels' invite link, code and members.
    const mine = spaces.filter((sp) => memberships.some((m) => m.space_id === sp.id && (m.role === "admin" || m.role === "moderator")));
    if (!mine.length) return <EmptyState icon="🔒" title="Admins only" />;
    return <ChannelAdmin spaces={mine} />;
  }

  return (
    <div>
      <Heading sub="Manage the Collective's channels, invitations and members.">Admin</Heading>
      <div className="mb-5 flex flex-wrap gap-1.5">
        {(
          [
            ["reports", "Reports"],
            ["engagement", "Engagement"],
            ["invites", "Invite links"],
            ["purchases", "Purchase access"],
            ["requests", "Invitation requests"],
            ["welcome", "Welcome message"],
            ["spaces", "Channels & pathways"],
            ["discover", "Explore & Partners cards"],
            ["members", "Members"],
          ] as [Tab, string][]
        ).map(([t, label]) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-[13.5px] font-semibold",
              tab === t ? "border-[var(--cm-ink)] bg-[var(--cm-navy)] text-white" : "border-[var(--cm-line-strong)] bg-[var(--cm-surface)] text-[var(--cm-ink)] hover:border-[#D4AF63]"
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "reports" && <Reports />}
      {tab === "engagement" && <EngagementDashboard />}
      {tab === "purchases" && <PurchaseAccess />}
      {tab === "invites" && <Invites />}
      {tab === "requests" && <InviteRequests />}
      {tab === "welcome" && <WelcomeMessage />}
      {tab === "spaces" && <Spaces />}
      {tab === "discover" && <Discover />}
      {tab === "members" && <Members />}
    </div>
  );
}

// ─── Invite links ──────────────────────────────────────────────────────────

function CopyButton({ text, label }: { text: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      size="sm"
      variant="outline"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {label}
    </Button>
  );
}

function Invites() {
  const { supabase, spaces, refresh } = useCommunity();
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [counts, setCounts] = useState<Record<string, number>>({});
  const origin = typeof window !== "undefined" ? window.location.origin : "";

  const load = useCallback(async () => {
    const [c, m] = await Promise.all([
      supabase.from("cm_space_codes").select("space_id, code"),
      supabase.from("cm_space_members").select("space_id"),
    ]);
    setCodes(Object.fromEntries(((c.data as { space_id: string; code: string }[]) ?? []).map((r) => [r.space_id, r.code])));
    const n: Record<string, number> = {};
    for (const r of (m.data as { space_id: string }[]) ?? []) n[r.space_id] = (n[r.space_id] ?? 0) + 1;
    setCounts(n);
  }, [supabase]);
  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-3">
      <p className="text-[14px] text-[var(--cm-muted-2)]">
        Share a channel&rsquo;s link <em>and</em> its code. New people create their account there; existing members use &ldquo;Already a member&rdquo;.
        Everyone who joins any channel also lands in Start Here and Community.
      </p>
      {spaces.map((s) => {
        const link = `${origin}/join/${s.slug === "start-here" ? "collective" : s.slug}`;
        const code = codes[s.id];
        return (
          <Card key={s.id} className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold text-[var(--cm-ink)]">
                {s.emoji} {s.name}{" "}
                <span className="ml-1 text-[12.5px] font-normal text-[var(--cm-muted)]">
                  {counts[s.id] ?? 0} {counts[s.id] === 1 ? "member" : "members"} · {s.visibility}
                  {s.is_default ? " · everyone" : ""}
                </span>
              </p>
              <label className="flex items-center gap-2 text-[13px] text-[var(--cm-muted-2)]">
                <input
                  type="checkbox"
                  checked={s.join_enabled}
                  onChange={async (e) => {
                    await supabase.from("cm_spaces").update({ join_enabled: e.target.checked }).eq("id", s.id);
                    await refresh();
                  }}
                />
                Accepting new members
              </label>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <code className="rounded-lg bg-[var(--cm-fill-2)] px-2.5 py-1.5 text-[13px] text-[var(--cm-ink)]">{link.replace(/^https?:\/\//, "")}</code>
              <CopyButton text={link} label="Link" />
              <code className="rounded-lg bg-[var(--cm-navy)] px-2.5 py-1.5 font-mono text-[13px] tracking-[0.15em] text-[#E9D7A9]">{code ?? "—"}</code>
              {code && <CopyButton text={code} label="Code" />}
              {code && <CopyButton text={`Join ${s.name}: ${link}\nInvite code: ${code}`} label="Both" />}
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  if (!confirm(`Replace the invite code for ${s.name}? The old code stops working immediately.`)) return;
                  await supabase.from("cm_space_codes").upsert({ space_id: s.id, code: newCode(), updated_at: new Date().toISOString() });
                  void load();
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" /> New code
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

// ─── Welcome message ───────────────────────────────────────────────────────

function WelcomeMessage() {
  const { supabase, profile } = useCommunity();
  const [body, setBody] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [saved, setSaved] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void supabase
      .from("cm_settings")
      .select("value")
      .eq("key", "welcome_dm")
      .maybeSingle()
      .then(({ data }: { data: { value: { enabled?: boolean; body?: string } } | null }) => {
        setBody(data?.value?.body ?? "");
        setEnabled(data?.value?.enabled ?? true);
      });
  }, [supabase]);

  async function save() {
    if (body === null) return;
    setSaved("saving");
    setError(null);
    const { error } = await supabase
      .from("cm_settings")
      .upsert({ key: "welcome_dm", value: { enabled, body: body.trim() }, updated_at: new Date().toISOString() });
    if (error) {
      setError(error.message);
      setSaved("idle");
      return;
    }
    setSaved("saved");
    setTimeout(() => setSaved("idle"), 2000);
  }

  if (body === null) return <PageLoading />;
  const preview = body.replaceAll("{first_name}", "Jordan");

  return (
    <div className="space-y-4">
      <p className="text-[14px] text-[var(--cm-muted-2)]">
        Every new member gets this as a private message from you, waiting in their Messages the first time they sign in. When they reply, it
        arrives in your Messages like any conversation. Write <code className="rounded bg-[var(--cm-fill-2)] px-1">{"{first_name}"}</code> where their
        first name should go.
      </p>
      <Card className="space-y-3 p-4">
        <label className="flex items-center gap-2 text-[14px] font-semibold text-[var(--cm-ink)]">
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} /> Send a welcome message to every new member
        </label>
        <TextArea value={body} onChange={(e) => setBody(e.target.value)} className="min-h-[260px]" disabled={!enabled} aria-label="Welcome message" />
        <ErrorNote>{error}</ErrorNote>
        <div className="flex justify-end">
          <Button variant="gold" onClick={save} disabled={saved === "saving"}>
            {saved === "saved" ? (
              <>
                <Check className="h-4 w-4" /> Saved
              </>
            ) : saved === "saving" ? (
              "Saving…"
            ) : (
              "Save welcome message"
            )}
          </Button>
        </div>
      </Card>
      <div>
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--cm-gold-text)]">Preview — how a new member named Jordan sees it</p>
        <Card className="p-4">
          <div className="flex items-start gap-3">
            <Avatar name={profile?.display_name} url={profile?.avatar_url} size={36} />
            <div className="max-w-[85%] rounded-2xl rounded-bl-md border border-[var(--cm-line)] bg-[var(--cm-surface)] px-3.5 py-2.5 shadow-sm">
              <p className="mb-1 text-[12px] font-semibold text-[var(--cm-ink)]">{profile?.display_name ?? "You"}</p>
              <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-[var(--cm-body)]">{enabled ? preview : "Welcome messages are turned off."}</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── Spaces & channels ─────────────────────────────────────────────────────

function Spaces() {
  const { spaces } = useCommunity();
  const [editing, setEditing] = useState<Partial<Space> | null>(null);
  const [channelsFor, setChannelsFor] = useState<Space | null>(null);

  const sections: SpaceSection[] = ["start", "community", "programs", "alumni"];
  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button variant="gold" size="sm" onClick={() => setEditing({ section: "programs", visibility: "private", join_enabled: true })}>
          <Plus className="h-4 w-4" /> New channel
        </Button>
      </div>
      {sections.map((sec) => (
        <section key={sec}>
          <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--cm-gold-text)]">{SECTION_LABELS[sec]}</h2>
          <div className="space-y-2">
            {spaces
              .filter((s) => s.section === sec)
              .map((s) => (
                <Card key={s.id} className="flex flex-wrap items-center gap-3 p-4">
                  <SpaceLogo space={s} size={30} emojiClassName="text-[24px]" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-[var(--cm-ink)]">{s.name}</p>
                    <p className="text-[12.5px] text-[var(--cm-muted)]">
                      /{s.slug} · {s.visibility}
                      {s.is_default ? " · everyone joins" : ""}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => setChannelsFor(s)}>
                    Pathways
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditing(s)}>
                    Edit
                  </Button>
                </Card>
              ))}
          </div>
        </section>
      ))}
      {editing && <SpaceEditor initial={editing} onClose={() => setEditing(null)} />}
      {channelsFor && <ChannelsEditor space={channelsFor} onClose={() => setChannelsFor(null)} />}
    </div>
  );
}

function SpaceEditor({ initial, onClose }: { initial: Partial<Space>; onClose: () => void }) {
  const { supabase, userId, refresh, spaces } = useCommunity();
  const existing = initial.id ? spaces.find((s) => s.id === initial.id) : undefined;
  const [f, setF] = useState({
    name: initial.name ?? "",
    slug: initial.slug ?? "",
    emoji: initial.emoji ?? "✨",
    tagline: initial.tagline ?? "",
    description: initial.description ?? "",
    section: (initial.section ?? "programs") as SpaceSection,
    visibility: initial.visibility ?? "private",
    is_default: initial.is_default ?? false,
    join_enabled: initial.join_enabled ?? true,
    sort_order: initial.sort_order ?? 200,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!f.name.trim()) return setError("Name is required.");
    const slug = slugify(f.slug || f.name);
    if (!slug) return setError("Please use letters or numbers in the link name.");
    setBusy(true);
    const row = { ...f, slug, name: f.name.trim(), tagline: f.tagline.trim() || null, description: f.description.trim() || null };
    if (initial.id) {
      const { error } = await supabase.from("cm_spaces").update(row).eq("id", initial.id);
      if (error) {
        setBusy(false);
        return setError(error.message.includes("duplicate") ? "That link name is taken." : error.message);
      }
    } else {
      const { data, error } = await supabase.from("cm_spaces").insert(row).select("id").single();
      if (error || !data) {
        setBusy(false);
        return setError(error?.message.includes("duplicate") ? "That link name is taken." : error?.message ?? "Couldn't create.");
      }
      const id = (data as { id: string }).id;
      await Promise.all([
        supabase.from("cm_space_codes").insert({ space_id: id, code: newCode() }),
        supabase.from("cm_space_members").insert({ space_id: id, user_id: userId, role: "admin", joined_via: "admin" }),
        supabase.from("cm_channels").insert([
          { space_id: id, slug: "home", name: `${f.name.trim()} Home`, emoji: "🏠", kind: "announcements", post_policy: "moderators", sort_order: 10 },
          { space_id: id, slug: "discussion", name: "Discussion", emoji: "💬", kind: "discussion", post_policy: "members", sort_order: 20 },
        ]),
      ]);
    }
    await refresh();
    setBusy(false);
    onClose();
  }

  return (
    <Modal open onClose={onClose} title={initial.id ? `Edit ${initial.name}` : "New channel"} wide>
      <div className="grid gap-3 sm:grid-cols-[80px_1fr]">
        <div>
          <Label>Emoji</Label>
          <Input value={f.emoji} onChange={(e) => setF({ ...f, emoji: e.target.value.slice(0, 4) })} className="text-center text-[20px]" />
        </div>
        <div>
          <Label>Name</Label>
          <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value, slug: initial.id ? f.slug : slugify(e.target.value) })} />
        </div>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <Label>Link name (/join/…)</Label>
          <Input value={f.slug} onChange={(e) => setF({ ...f, slug: e.target.value })} />
        </div>
        <div>
          <Label>Section</Label>
          <select value={f.section} onChange={(e) => setF({ ...f, section: e.target.value as SpaceSection })} className="w-full rounded-xl border border-[var(--cm-line-strong)] bg-[var(--cm-surface)] px-3 py-2.5 text-[15px]">
            {Object.entries(SECTION_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <Label>Tagline</Label>
          <Input value={f.tagline} onChange={(e) => setF({ ...f, tagline: e.target.value })} />
        </div>
        <div className="sm:col-span-2">
          <Label>Description (shown on the join page)</Label>
          <TextArea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className="min-h-[70px]" />
        </div>
        <div>
          <Label>Visibility</Label>
          <select value={f.visibility} onChange={(e) => setF({ ...f, visibility: e.target.value as Space["visibility"] })} className="w-full rounded-xl border border-[var(--cm-line-strong)] bg-[var(--cm-surface)] px-3 py-2.5 text-[15px]">
            <option value="private">Private — members only, invite code to join</option>
            <option value="public">Public — every Collective member can read and join</option>
          </select>
        </div>
        <div>
          <Label>Order</Label>
          <Input type="number" value={f.sort_order} onChange={(e) => setF({ ...f, sort_order: Number(e.target.value) })} />
        </div>
      </div>
      {existing ? (
        <div className="mt-4 rounded-xl border border-[var(--cm-line-soft)] bg-[var(--cm-surface)] p-3.5">
          <SpaceBrandingEditor space={existing} />
        </div>
      ) : (
        <p className="mt-3 text-[12.5px] text-[var(--cm-muted)]">You can add a cover image and logo once the channel is created.</p>
      )}
      <div className="mt-3 space-y-1.5 text-[14px] text-[var(--cm-body)]">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={f.is_default} onChange={(e) => setF({ ...f, is_default: e.target.checked })} /> Everyone who joins the Collective is added automatically
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={f.join_enabled} onChange={(e) => setF({ ...f, join_enabled: e.target.checked })} /> Accepting new members through its join link
        </label>
      </div>
      <div className="mt-3">
        <ErrorNote>{error}</ErrorNote>
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        {initial.id ? (
          <Button
            variant="danger"
            size="sm"
            onClick={async () => {
              if (!confirm(`Archive ${initial.name}? It disappears for members; nothing is deleted.`)) return;
              await supabase.from("cm_spaces").update({ archived: true }).eq("id", initial.id);
              await refresh();
              onClose();
            }}
          >
            Archive channel
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="gold" onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function ChannelsEditor({ space, onClose }: { space: Space; onClose: () => void }) {
  const { supabase, refresh } = useCommunity();
  const [rows, setRows] = useState<Channel[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase.from("cm_channels").select("*").eq("space_id", space.id).order("sort_order");
    setRows((data as Channel[]) ?? []);
  }, [supabase, space.id]);
  useEffect(() => {
    void load();
  }, [load]);

  async function update(id: string, patch: Partial<Channel>) {
    setRows((r) => (r ?? []).map((c) => (c.id === id ? { ...c, ...patch } : c)));
    const { error } = await supabase.from("cm_channels").update(patch).eq("id", id);
    if (error) setError(error.message);
  }

  async function add() {
    const n = (rows?.length ?? 0) + 1;
    const { error } = await supabase
      .from("cm_channels")
      .insert({ space_id: space.id, slug: `channel-${Date.now().toString(36)}`, name: `New pathway ${n}`, emoji: "💬", sort_order: (rows?.at(-1)?.sort_order ?? 0) + 10 });
    if (error) setError(error.message);
    void load();
  }

  return (
    <Modal
      open
      onClose={() => {
        void refresh();
        onClose();
      }}
      title={`${space.emoji} ${space.name} — pathways`}
      wide
    >
      <ErrorNote>{error}</ErrorNote>
      <details className="mt-3 rounded-xl border border-[var(--cm-line-soft)] px-3 py-2.5">
        <summary className="cursor-pointer text-[13.5px] font-semibold text-[var(--cm-ink)]">Cover image &amp; logo</summary>
        <div className="mt-3">
          <SpaceBrandingEditor space={space} />
        </div>
      </details>
      {rows === null ? (
        <PageLoading />
      ) : (
        <div className="space-y-2">
          {rows.map((c) => (
            <div key={c.id} className={cn("rounded-xl border border-[var(--cm-line)] bg-[var(--cm-surface)] p-3", c.archived && "opacity-50")}>
              <div className="grid gap-2 sm:grid-cols-[56px_1fr_150px_150px]">
                <Input value={c.emoji ?? ""} onChange={(e) => update(c.id, { emoji: e.target.value.slice(0, 4) })} className="text-center" aria-label="Emoji" />
                <Input value={c.name} onChange={(e) => update(c.id, { name: e.target.value })} onBlur={(e) => !c.slug.startsWith("channel-") || update(c.id, { slug: slugify(e.target.value) || c.slug })} aria-label="Name" />
                <select value={c.kind} onChange={(e) => update(c.id, { kind: e.target.value as Channel["kind"] })} className="rounded-xl border border-[var(--cm-line-strong)] bg-[var(--cm-surface)] px-2 text-[13.5px]" aria-label="Kind">
                  <option value="discussion">Discussion</option>
                  <option value="announcements">Announcements</option>
                </select>
                <select value={c.post_policy} onChange={(e) => update(c.id, { post_policy: e.target.value as Channel["post_policy"] })} className="rounded-xl border border-[var(--cm-line-strong)] bg-[var(--cm-surface)] px-2 text-[13.5px]" aria-label="Who can post">
                  <option value="members">Anyone posts</option>
                  <option value="moderators">Admins post</option>
                </select>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Input value={c.prompt ?? ""} onChange={(e) => update(c.id, { prompt: e.target.value || null })} placeholder="Composer prompt (optional)" className="flex-1 text-[13.5px]" />
                <Input type="number" value={c.sort_order} onChange={(e) => update(c.id, { sort_order: Number(e.target.value) })} className="w-20 text-[13.5px]" aria-label="Order" />
                <Button size="sm" variant="ghost" onClick={() => update(c.id, { archived: !c.archived })}>
                  {c.archived ? "Restore" : <Trash2 className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={add}>
            <Plus className="h-4 w-4" /> Add pathway
          </Button>
        </div>
      )}
    </Modal>
  );
}

// ─── Discover cards ────────────────────────────────────────────────────────

function Discover() {
  const { supabase, spaces } = useCommunity();
  const [rows, setRows] = useState<DiscoverCard[] | null>(null);
  const load = useCallback(async () => {
    const { data } = await supabase.from("cm_discover_cards").select("*").order("sort_order");
    setRows((data as DiscoverCard[]) ?? []);
  }, [supabase]);
  useEffect(() => {
    void load();
  }, [load]);

  async function update(id: string, patch: Partial<DiscoverCard>) {
    setRows((r) => (r ?? []).map((c) => (c.id === id ? { ...c, ...patch } : c)));
    await supabase.from("cm_discover_cards").update(patch).eq("id", id);
  }

  if (rows === null) return <PageLoading />;
  return (
    <div className="space-y-3">
      <p className="text-[14px] text-[var(--cm-muted-2)]">
        Each card shows either under &ldquo;Explore LifeCharter&rdquo; on members&rsquo; home screens or on the Partners page. On Home, a card tied to a channel is hidden from people already in it.
        For the link, use a web address — or type <code className="rounded bg-[var(--cm-fill-2)] px-1">dm:</code> followed by a note (e.g. <code className="rounded bg-[var(--cm-fill-2)] px-1">dm:Hi AmiLynne, I&apos;d like to hear about…</code>) to open a private message to you with that note ready to send.
      </p>
      {rows.map((c) => (
        <Card key={c.id} className={cn("space-y-2 p-4", !c.active && "opacity-60")}>
          <div className="grid gap-2 sm:grid-cols-2">
            <Input value={c.title} onChange={(e) => update(c.id, { title: e.target.value })} aria-label="Title" />
            <select value={c.space_id ?? ""} onChange={(e) => update(c.id, { space_id: e.target.value || null })} className="rounded-xl border border-[var(--cm-line-strong)] bg-[var(--cm-surface)] px-3 text-[14px]" aria-label="Space">
              <option value="">Not tied to a channel</option>
              {spaces.map((s) => (
                <option key={s.id} value={s.id}>
                  Hide from members of {s.name}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-[13.5px]">
            Show on
            <select value={c.placement} onChange={(e) => update(c.id, { placement: e.target.value as DiscoverCard["placement"] })} className="rounded-xl border border-[var(--cm-line-strong)] bg-[var(--cm-surface)] px-3 py-1.5 text-[14px]">
              <option value="home">Home (Explore LifeCharter)</option>
              <option value="partners">Partners page</option>
            </select>
          </label>
          <Input value={c.blurb ?? ""} onChange={(e) => update(c.id, { blurb: e.target.value || null })} placeholder="Short description" />
          <Input value={c.teaser ?? ""} onChange={(e) => update(c.id, { teaser: e.target.value || null })} placeholder="A glimpse from inside (optional)" />
          <div className="grid gap-2 sm:grid-cols-[1fr_160px]">
            <Input value={c.cta_url ?? ""} onChange={(e) => update(c.id, { cta_url: e.target.value || null })} placeholder="Web address, or dm: then a note to open a message to you" />
            <Input value={c.cta_label} onChange={(e) => update(c.id, { cta_label: e.target.value })} placeholder="Button text" />
          </div>
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-[13.5px]">
              <input type="checkbox" checked={c.active} onChange={(e) => update(c.id, { active: e.target.checked })} /> Showing
            </label>
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                if (!confirm("Delete this card?")) return;
                await supabase.from("cm_discover_cards").delete().eq("id", c.id);
                void load();
              }}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      ))}
      <Button
        variant="outline"
        size="sm"
        onClick={async () => {
          await supabase.from("cm_discover_cards").insert({ title: "New card", sort_order: (rows.at(-1)?.sort_order ?? 0) + 10 });
          void load();
        }}
      >
        <Plus className="h-4 w-4" /> Add card
      </Button>
    </div>
  );
}

// ─── Members ───────────────────────────────────────────────────────────────

function Members() {
  const { supabase, plusIds, refresh } = useCommunity();
  const [rows, setRows] = useState<(Profile & { spaces: number })[] | null>(null);
  const [q, setQ] = useState("");
  const [paid, setPaid] = useState<Set<string>>(new Set());
  const [busyId, setBusyId] = useState<string | null>(null);
  useEffect(() => {
    void (async () => {
      const [p, m, subs] = await Promise.all([
        supabase.from("cm_profiles").select("*").order("created_at", { ascending: false }).limit(1000),
        supabase.from("cm_space_members").select("user_id"),
        supabase.rpc("cm_admin_plus_paid_ids"),
      ]);
      const n: Record<string, number> = {};
      for (const r of (m.data as { user_id: string }[]) ?? []) n[r.user_id] = (n[r.user_id] ?? 0) + 1;
      setRows(((p.data as Profile[]) ?? []).map((x) => ({ ...x, spaces: n[x.user_id] ?? 0 })));
      setPaid(new Set((subs.data as string[] | null) ?? []));
    })();
  }, [supabase]);

  async function togglePlus(userId: string, on: boolean) {
    setBusyId(userId);
    await supabase.rpc("cm_admin_set_plus", { p_user: userId, p_on: on });
    await refresh();
    setBusyId(null);
  }

  if (rows === null) return <PageLoading />;
  const list = rows.filter((r) => !q || r.display_name.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-[14px] text-[var(--cm-muted-2)]">
          {rows.length} members · {plusIds.size} with Plus
        </p>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="max-w-xs" />
      </div>
      <Card className="divide-y divide-[var(--cm-line-soft)] overflow-hidden">
        {list.map((p) => {
          const hasPlus = plusIds.has(p.user_id);
          const isPaid = paid.has(p.user_id);
          return (
            <div key={p.user_id} className="flex items-center gap-3 px-4 py-3 hover:bg-[var(--cm-fill)]">
              <Link href={`/community/members/${p.user_id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar name={p.display_name} url={p.avatar_url} size={36} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-[var(--cm-ink)]">{p.display_name}</span>
                  <span className="block text-[12.5px] text-[var(--cm-muted)]">
                    Joined {timeAgo(p.created_at)} · {p.spaces} {p.spaces === 1 ? "channel" : "channels"}
                  </span>
                </span>
              </Link>
              {p.status === "suspended" && <Badge tone="gray">Paused</Badge>}
              {isPaid ? (
                <Badge>Plus · paid</Badge>
              ) : (
                <Button size="sm" variant={hasPlus ? "ghost" : "navy"} disabled={busyId === p.user_id} onClick={() => togglePlus(p.user_id, !hasPlus)}>
                  {hasPlus ? "Remove gifted Plus" : "Gift Plus"}
                </Button>
              )}
            </div>
          );
        })}
      </Card>
    </div>
  );
}

interface InviteRequest {
  id: string;
  email: string;
  name: string | null;
  source: string | null;
  utm: Record<string, string> | null;
  referrer: string | null;
  sent_count: number;
  joined_at: string | null;
  created_at: string;
}

// Leads from the public landing page (lccommandsuite.com/collective).
function InviteRequests() {
  const { supabase } = useCommunity();
  const [rows, setRows] = useState<InviteRequest[] | null>(null);
  useEffect(() => {
    void supabase
      .from("cm_invite_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(1000)
      .then(({ data }: { data: InviteRequest[] | null }) => setRows(data ?? []));
  }, [supabase]);
  if (rows === null) return <PageLoading />;
  const joined = rows.filter((r) => r.joined_at).length;
  const origin = (r: InviteRequest) => {
    const u = r.utm ?? {};
    const campaign = [u.utm_source, u.utm_medium, u.utm_campaign].filter(Boolean).join(" / ") || u.ref;
    if (campaign) return campaign;
    try {
      return r.referrer ? new URL(r.referrer).hostname.replace(/^www\./, "") : "direct";
    } catch {
      return "direct";
    }
  };
  return (
    <div>
      <p className="mb-3 text-[14px] text-[var(--cm-muted-2)]">
        {rows.length} {rows.length === 1 ? "request" : "requests"} · {joined} joined
        {rows.length ? ` (${Math.round((joined / rows.length) * 100)}%)` : ""} · from{" "}
        <a href="/collective" target="_blank" className="underline">
          the landing page
        </a>
      </p>
      {rows.length === 0 ? (
        <EmptyState icon="✉️" title="No invitation requests yet">
          Share {collectiveDisplayHost()}. Add ?utm_source=instagram (or any source) to a link to see which channels bring people in.
        </EmptyState>
      ) : (
        <Card className="divide-y divide-[var(--cm-line-soft)] overflow-hidden">
          {rows.map((r) => (
            <div key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
              <span className="min-w-0 flex-1">
                <span className="block font-semibold text-[var(--cm-ink)]">{r.name || r.email}</span>
                <span className="block truncate text-[12.5px] text-[var(--cm-muted)]">
                  {r.name ? `${r.email} · ` : ""}
                  {timeAgo(r.created_at)} · {origin(r)}
                  {r.sent_count > 1 ? ` · sent ${r.sent_count}×` : ""}
                </span>
              </span>
              {r.joined_at ? <Badge tone="green">Joined</Badge> : <Badge tone="gray">Invited</Badge>}
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

interface ReportRow {
  id: string;
  reporter_id: string | null;
  target_type: "post" | "comment" | "message" | "profile";
  target_id: string;
  target_user_id: string;
  reason: string;
  details: string | null;
  snapshot: string | null;
  status: "open" | "removed" | "dismissed" | "restored";
  auto_hidden: boolean;
  resolved_at: string | null;
  created_at: string;
}

// Safety queue: member reports + the automatic filter. Aim to act within 24 hours.
function Reports() {
  const { supabase } = useCommunity();
  const [rows, setRows] = useState<ReportRow[] | null>(null);
  const [view, setView] = useState<"open" | "closed">("open");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    const { data } = await supabase.from("cm_reports").select("*").order("created_at", { ascending: false }).limit(500);
    setRows((data as ReportRow[]) ?? []);
  }, [supabase]);
  useEffect(() => {
    void load();
  }, [load]);
  const people = useProfiles((rows ?? []).flatMap((r) => [r.reporter_id, r.target_user_id]));

  async function act(r: ReportRow, action: "remove" | "dismiss" | "pause" | "restore") {
    if (action === "pause" && !confirm("Pause this member's access to the Collective?")) return;
    setBusy(r.id);
    setError(null);
    const { error } = await supabase.rpc("cm_admin_resolve_report", { p_report: r.id, p_action: action });
    if (error) setError(error.message);
    await load();
    setBusy(null);
  }

  if (rows === null) return <PageLoading />;
  const open = rows.filter((r) => r.status === "open");
  const list = view === "open" ? open : rows.filter((r) => r.status !== "open");
  const link = (r: ReportRow) =>
    r.target_type === "post" ? `/community/post/${r.target_id}` : r.target_type === "profile" ? `/community/members/${r.target_id}` : null;
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[14px] text-[var(--cm-muted-2)]">
          {open.length} open · reports and the automatic filter. Aim to act within 24 hours.
        </p>
        <div className="flex gap-1.5">
          {(["open", "closed"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn("rounded-full px-3 py-1 text-[13px] font-semibold", view === v ? "bg-[var(--cm-navy)] text-white" : "bg-[var(--cm-fill)] text-[var(--cm-ink)]")}
            >
              {v === "open" ? "Open" : "Resolved"}
            </button>
          ))}
        </div>
      </div>
      <ErrorNote>{error}</ErrorNote>
      {list.length === 0 ? (
        <EmptyState icon="🛡️" title={view === "open" ? "Nothing to review" : "No resolved reports yet"} />
      ) : (
        <div className="space-y-3">
          {list.map((r) => {
            const who = people[r.target_user_id]?.display_name ?? "A member";
            const by = r.reporter_id ? people[r.reporter_id]?.display_name ?? "A member" : "Automatic filter";
            const href = link(r);
            return (
              <Card key={r.id} className="p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[var(--cm-ink)]">
                      {r.reason} <span className="font-normal text-[var(--cm-muted-2)]">· {r.target_type} by {who}</span>
                    </p>
                    <p className="text-[12.5px] text-[var(--cm-muted)]">
                      Reported by {by} · {timeAgo(r.created_at)}
                      {r.auto_hidden && " · hidden automatically until reviewed"}
                    </p>
                  </div>
                  {r.status !== "open" && <Badge tone={r.status === "removed" ? "gray" : "green"}>{r.status}</Badge>}
                </div>
                {r.snapshot && <p className="mt-2 whitespace-pre-line rounded-xl bg-[var(--cm-fill)] px-3 py-2 text-[14px] text-[var(--cm-body)]">{r.snapshot}</p>}
                {r.details && <p className="mt-2 text-[13.5px] text-[var(--cm-muted-2)]">&ldquo;{r.details}&rdquo;</p>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {href && (
                    <Link href={href} className="inline-flex items-center rounded-lg px-2.5 py-1.5 text-[13px] font-semibold text-[var(--cm-link)] hover:underline">
                      View
                    </Link>
                  )}
                  {r.status === "open" && (
                    <>
                      {r.target_type !== "profile" &&
                        (r.auto_hidden ? (
                          <Button size="sm" variant="ghost" disabled={busy === r.id} onClick={() => act(r, "restore")}>
                            Restore — it&rsquo;s fine
                          </Button>
                        ) : (
                          <Button size="sm" variant="danger" disabled={busy === r.id} onClick={() => act(r, "remove")}>
                            Remove {r.target_type === "comment" ? "reply" : r.target_type}
                          </Button>
                        ))}
                      {r.auto_hidden && (
                        <Button size="sm" variant="danger" disabled={busy === r.id} onClick={() => act(r, "remove")}>
                          Keep it removed
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" disabled={busy === r.id} onClick={() => act(r, "pause")}>
                        Pause {who}
                      </Button>
                      {!r.auto_hidden && (
                        <Button size="sm" variant="ghost" disabled={busy === r.id} onClick={() => act(r, "dismiss")}>
                          Dismiss
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Channel admin (for channel admins/moderators who aren't Collective admins) ───

function ChannelAdmin({ spaces }: { spaces: Space[] }) {
  return (
    <div>
      <Heading sub="Invite people to the channels you run, see who's in them, and set each channel's cover and logo.">Channel admin</Heading>
      <div className="space-y-5">
        {spaces.map((s) => (
          <ChannelAdminCard key={s.id} space={s} />
        ))}
      </div>
    </div>
  );
}

function ChannelAdminCard({ space }: { space: Space }) {
  const { supabase } = useCommunity();
  const [code, setCode] = useState<string | null>(null);
  const [rows, setRows] = useState<{ user_id: string; role: string; joined_at: string }[] | null>(null);
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const link = `${origin}/join/${space.slug === "start-here" ? "collective" : space.slug}`;
  useEffect(() => {
    void (async () => {
      const [c, m] = await Promise.all([
        supabase.from("cm_space_codes").select("code").eq("space_id", space.id).maybeSingle(),
        supabase.from("cm_space_members").select("user_id, role, joined_at").eq("space_id", space.id).order("joined_at", { ascending: false }),
      ]);
      setCode((c.data as { code: string } | null)?.code ?? null);
      setRows((m.data as { user_id: string; role: string; joined_at: string }[]) ?? []);
    })();
  }, [supabase, space.id]);
  const profiles = useProfiles((rows ?? []).map((r) => r.user_id));

  return (
    <Card className="p-4">
      <p className="flex flex-wrap items-center gap-x-2 font-semibold text-[var(--cm-ink)]">
        <SpaceLogo space={space} size={22} /> {space.name}{" "}
        <span className="ml-1 text-[12.5px] font-normal text-[var(--cm-muted)]">
          {rows ? `${rows.length} ${rows.length === 1 ? "member" : "members"}` : "…"}
          {space.join_enabled ? "" : " · not accepting new members"}
        </span>
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <code className="rounded-lg bg-[var(--cm-fill-2)] px-2.5 py-1.5 text-[13px] text-[var(--cm-ink)]">{link.replace(/^https?:\/\//, "")}</code>
        <CopyButton text={link} label="Link" />
        <code className="rounded-lg bg-[var(--cm-navy)] px-2.5 py-1.5 font-mono text-[13px] tracking-[0.15em] text-[#E9D7A9]">{code ?? "—"}</code>
        {code && <CopyButton text={code} label="Code" />}
        {code && <CopyButton text={`Join ${space.name}: ${link}\nInvite code: ${code}`} label="Both" />}
      </div>
      <p className="mt-2 text-[12.5px] text-[var(--cm-muted)]">
        Share the link <em>and</em> the code. New people create their account there; existing members use &ldquo;Already a member&rdquo;. To change the code, message a Collective admin.
      </p>
      {rows === null ? (
        <PageLoading />
      ) : rows.length === 0 ? (
        <p className="mt-3 text-[13.5px] text-[var(--cm-muted-2)]">No members yet.</p>
      ) : (
        <div className="mt-3 divide-y divide-[var(--cm-line-soft)] rounded-xl border border-[var(--cm-line-soft)]">
          {rows.map((r) => {
            const p = profiles[r.user_id];
            const name = p?.display_name || "Member";
            return (
              <Link key={r.user_id} href={`/community/members/${r.user_id}`} className="flex items-center gap-3 px-3 py-2.5 hover:bg-[var(--cm-fill)]">
                <Avatar name={name} url={p?.avatar_url ?? null} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-[var(--cm-ink)]">{name}</span>
                  <span className="block text-[12.5px] text-[var(--cm-muted)]">Joined {timeAgo(r.joined_at)}</span>
                </span>
                {r.role !== "member" && <Badge tone="gray">{r.role === "admin" ? "Admin" : "Moderator"}</Badge>}
              </Link>
            );
          })}
        </div>
      )}
    </Card>
  );
}
