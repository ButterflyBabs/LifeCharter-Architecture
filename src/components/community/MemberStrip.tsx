"use client";

// The row of faces across the top of Home: the Collective's host first, then
// the newest members. Only people who show themselves in the directory.
import Link from "next/link";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { useCommunity } from "@/lib/community/context";
import { Avatar } from "./ui";

interface Face {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  created_at: string;
}

const NEW_DAYS = 14;

export function MemberStrip() {
  const { supabase, userId, blockedIds } = useCommunity();
  const [faces, setFaces] = useState<Face[]>([]);

  useEffect(() => {
    if (!userId) return;
    void (async () => {
      const [{ data: people }, { data: admins }] = await Promise.all([
        supabase
          .from("cm_profiles")
          .select("user_id, display_name, avatar_url, created_at")
          .eq("status", "active")
          .eq("show_in_directory", true)
          .neq("user_id", userId)
          .order("created_at", { ascending: false })
          .limit(40),
        supabase.from("cm_admins").select("user_id"),
      ]);
      const hosts = new Set(((admins as { user_id: string }[]) ?? []).map((a) => a.user_id));
      const list = ((people as Face[]) ?? []).filter((p) => !blockedIds.has(p.user_id));
      setFaces([...list.filter((p) => hosts.has(p.user_id)), ...list.filter((p) => !hosts.has(p.user_id))]);
    })();
  }, [supabase, userId, blockedIds]);

  if (!faces.length) return null;

  return (
    <nav aria-label="Members" className="-mx-4 flex gap-3 overflow-x-auto px-4 py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:-mx-1 sm:px-1">
      {faces.map((f) => {
        const isNew = Date.now() - new Date(f.created_at).getTime() < NEW_DAYS * 86_400_000;
        return (
          <Link key={f.user_id} href={`/community/members/${f.user_id}`} className="flex w-[60px] shrink-0 flex-col items-center gap-1">
            <span className={cn("rounded-full p-[2px]", isNew ? "bg-[#D4AF63]" : "bg-[var(--cm-line)]")}>
              <Avatar name={f.display_name} url={f.avatar_url} size={52} />
            </span>
            <span className="w-full truncate text-center text-[11.5px] text-[var(--cm-muted-2)]">{f.display_name.split(" ")[0]}</span>
          </Link>
        );
      })}
    </nav>
  );
}
