"use client";

// Posts the member has saved with the bookmark, newest save first. Private.
import { useEffect, useState } from "react";
import { PostCard } from "@/components/community/Feed";
import { EmptyState, Heading, PageLoading } from "@/components/community/ui";
import { useCommunity } from "@/lib/community/context";
import type { Post, Reaction } from "@/lib/community/types";

export default function SavedPage() {
  const { supabase, userId, spaces, channels } = useCommunity();
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [reactions, setReactions] = useState<Record<string, Reaction[]>>({});

  useEffect(() => {
    if (!userId) return;
    void (async () => {
      const { data: rows } = await supabase.from("cm_saved_posts").select("post_id").eq("user_id", userId).order("created_at", { ascending: false }).limit(100);
      const ids = ((rows as { post_id: string }[]) ?? []).map((r) => r.post_id);
      if (!ids.length) return setPosts([]);
      const [{ data: found }, { data: rx }] = await Promise.all([
        supabase.from("cm_posts").select("*").in("id", ids).is("deleted_at", null),
        supabase.from("cm_reactions").select("*").in("post_id", ids),
      ]);
      const byId = new Map(((found as Post[]) ?? []).map((p) => [p.id, p]));
      const grouped: Record<string, Reaction[]> = {};
      for (const r of (rx as Reaction[]) ?? []) (grouped[r.post_id!] ||= []).push(r);
      setReactions(grouped);
      setPosts(ids.map((id) => byId.get(id)).filter(Boolean) as Post[]);
    })();
  }, [supabase, userId]);

  const label = (p: Post) => {
    const c = channels.find((x) => x.id === p.channel_id);
    const s = spaces.find((x) => x.id === p.space_id);
    return c && s ? { name: c.name, emoji: c.emoji, href: `/community/s/${s.slug}/${c.slug}` } : undefined;
  };

  return (
    <div>
      <Heading sub="Posts you've bookmarked. Only you can see this list.">Saved</Heading>
      {posts === null ? (
        <PageLoading />
      ) : posts.length === 0 ? (
        <EmptyState icon="🔖" title="Nothing saved yet">
          Tap the bookmark on any post to keep it here.
        </EmptyState>
      ) : (
        <div className="space-y-4">
          {posts.map((p) => (
            <PostCard
              key={p.id}
              post={p}
              reactions={reactions[p.id] ?? []}
              onReactions={(r) => setReactions((prev) => ({ ...prev, [p.id]: r }))}
              onChanged={(np) => setPosts((prev) => (prev ?? []).map((x) => (x.id === np.id ? np : x)))}
              onDeleted={(id) => setPosts((prev) => (prev ?? []).filter((x) => x.id !== id))}
              channelLabel={label(p)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
