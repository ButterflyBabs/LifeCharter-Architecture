"use client";

// Chats > Public: every channel the member can open, as a chat list, busiest
// first. (Private conversations are on the other tab.)
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCommunity, useProfiles } from "@/lib/community/context";
import { timeAgo } from "@/lib/community/format";
import { toPlain } from "@/lib/community/mentions";
import type { Post } from "@/lib/community/types";
import { useViewAs } from "@/lib/community/prefs";
import { Card, EmptyState, PageLoading } from "./ui";

export function PublicChats({ q }: { q: string }) {
  const { supabase, spaces, channels, memberships, isAdmin } = useCommunity();
  const [viewAs] = useViewAs();
  const [latest, setLatest] = useState<Record<string, Post> | null>(null);

  // The same channels the desktop menu shows: public ones plus your own.
  const adminOnly = new Set(memberships.filter((m) => m.joined_via === "admin").map((m) => m.space_id));
  const mine = new Set(memberships.map((m) => m.space_id));
  const visible = spaces.filter((s) => {
    if (s.visibility === "public" || s.is_default) return true;
    if (!mine.has(s.id)) return false;
    return !(isAdmin && viewAs === "member" && adminOnly.has(s.id));
  });
  const spaceById = new Map(visible.map((s) => [s.id, s]));
  const rooms = channels.filter((c) => spaceById.has(c.space_id));
  const key = rooms.map((c) => c.id).join(",");

  useEffect(() => {
    if (!key) return setLatest({});
    void supabase
      .from("cm_posts")
      .select("*")
      .in("channel_id", key.split(","))
      .is("deleted_at", null)
      .order("last_activity_at", { ascending: false })
      .limit(300)
      .then(({ data }: { data: Post[] | null }) => {
        const first: Record<string, Post> = {};
        for (const p of data ?? []) first[p.channel_id] ??= p;
        setLatest(first);
      });
  }, [supabase, key]);

  const people = useProfiles(Object.values(latest ?? {}).map((p) => p.author_id));

  if (latest === null) return <PageLoading />;

  const term = q.trim().toLowerCase();
  const list = rooms
    .filter((c) => !term || `${c.name} ${spaceById.get(c.space_id)!.name}`.toLowerCase().includes(term))
    .sort((a, b) => (latest[b.id]?.last_activity_at ?? "").localeCompare(latest[a.id]?.last_activity_at ?? ""));

  if (!list.length) {
    return (
      <EmptyState icon="🔎" title="No channel matches">
        Try a different word.
      </EmptyState>
    );
  }

  return (
    <Card className="divide-y divide-[var(--cm-line-soft)] overflow-hidden">
      {list.map((c) => {
        const space = spaceById.get(c.space_id)!;
        const post = latest[c.id];
        const who = post ? people[post.author_id]?.display_name?.split(" ")[0] : null;
        return (
          <Link key={c.id} href={`/community/s/${space.slug}/${c.slug}`} className="flex items-center gap-3 px-4 py-3 hover:bg-[var(--cm-fill)]">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--cm-gold-soft)] text-[20px]" aria-hidden>
              {c.emoji ?? "💬"}
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className="truncate font-semibold text-[var(--cm-ink)]">{c.name}</span>
                <span className="shrink-0 text-[12px] text-[var(--cm-muted)]">{post ? timeAgo(post.last_activity_at) : ""}</span>
              </span>
              <span className="block truncate text-[13.5px] text-[var(--cm-muted-2)]">
                {post ? `${who ? `${who}: ` : ""}${toPlain(post.title || post.body) || "📷 Photo"}` : (c.description ?? "No posts yet")}
              </span>
              <span className="block truncate text-[11.5px] text-[var(--cm-muted)]">{space.name}</span>
            </span>
          </Link>
        );
      })}
    </Card>
  );
}
