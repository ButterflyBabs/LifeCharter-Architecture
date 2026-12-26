"use client";

// Partner offers, written by admins under Admin > Explore & Partners cards.
import Link from "next/link";
import { useEffect, useState } from "react";
import { useCommunity } from "@/lib/community/context";
import type { DiscoverCard } from "@/lib/community/types";
import { useIsNativeApp } from "@/lib/community/native";
import { DiscoverTile } from "@/components/community/DiscoverTile";
import { Button, EmptyState, Heading, PageLoading } from "@/components/community/ui";

export default function PartnersPage() {
  const { supabase, isAdmin } = useCommunity();
  const native = useIsNativeApp();
  const [cards, setCards] = useState<DiscoverCard[] | null>(null);

  useEffect(() => {
    void supabase
      .from("cm_discover_cards")
      .select("*")
      .eq("active", true)
      .eq("placement", "partners")
      .order("sort_order")
      .then(({ data }: { data: DiscoverCard[] | null }) => setCards(data ?? []));
  }, [supabase]);

  // The iPhone app never links out to sales pages (App Store rules).
  const shown = (cards ?? []).filter((c) => !native || !c.cta_url || c.cta_url.startsWith("dm:"));

  return (
    <div>
      <Heading sub="Offers from LifeCharter partners.">Partners</Heading>
      {isAdmin && (
        <Link href="/community/admin?tab=discover" className="mb-4 inline-block">
          <Button variant="gold" size="sm">Add or edit partner cards</Button>
        </Link>
      )}
      {cards === null ? (
        <PageLoading />
      ) : shown.length === 0 ? (
        <EmptyState icon="🤝" title="No partner offers yet">
          They will appear here as they are added.
        </EmptyState>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {shown.map((c) => (
            <DiscoverTile key={c.id} card={c} />
          ))}
        </div>
      )}
    </div>
  );
}
