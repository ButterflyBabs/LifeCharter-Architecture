"use client";

// Support: a private message to a LifeCharter admin, plus the answers page.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { HelpCircle, MessageCircle } from "lucide-react";
import { useCommunity } from "@/lib/community/context";
import { Button, Card, ErrorNote, Heading } from "@/components/community/ui";

export default function SupportPage() {
  const { supabase, userId, isAdmin } = useCommunity();
  const router = useRouter();
  const [adminId, setAdminId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void supabase
      .from("cm_admins")
      .select("user_id")
      .order("created_at")
      .then(({ data }: { data: { user_id: string }[] | null }) => setAdminId((data ?? []).find((a) => a.user_id !== userId)?.user_id ?? null));
  }, [supabase, userId]);

  async function messageAdmin() {
    if (!adminId) return;
    setError(null);
    const { data, error } = await supabase.rpc("cm_start_dm", { p_other: adminId });
    if (error) return setError(error.message);
    router.push(`/community/messages/${data}`);
  }

  return (
    <div>
      <Heading sub="Get help with the Collective.">Support</Heading>
      <Card className="space-y-3 p-5">
        {isAdmin ? (
          <>
            <p className="text-[14.5px] text-[var(--cm-muted-2)]">Members&rsquo; support messages arrive in Live Chats, under Private.</p>
            <Link href="/community/messages?tab=private" className="inline-block">
              <Button variant="gold">
                <MessageCircle className="h-4 w-4" /> Open private chats
              </Button>
            </Link>
          </>
        ) : (
          <>
            <p className="text-[14.5px] text-[var(--cm-muted-2)]">Send a private message to a LifeCharter admin.</p>
            <Button variant="gold" onClick={messageAdmin} disabled={!adminId}>
              <MessageCircle className="h-4 w-4" /> Message an admin
            </Button>
          </>
        )}
        <ErrorNote>{error}</ErrorNote>
      </Card>
      <Link href="/community/help" className="mt-4 flex items-center gap-2 text-[14.5px] font-semibold text-[var(--cm-gold-text)] hover:underline">
        <HelpCircle className="h-4 w-4" /> Look for your answer in Help &amp; Q&amp;A
      </Link>
    </div>
  );
}
