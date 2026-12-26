import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { sessionUser } from "@/lib/authz";
import { isHousePlan } from "@/lib/housePlan";

export const dynamic = "force-dynamic";

// The Partners page: the signed-in member's own affiliate links, matched by
// their sign-in email. Collective sign-ups don't prove the email address, so
// only the links (which are made to be shared) are returned here. The private
// report page is never shown on screen; it is emailed to that address.
type Db = ReturnType<typeof createServerClient>;
type Aff = { id: string; master_plan_id: string; code: string; status: string; portal_token: string | null };
const SITE = "https://lccommandsuite.com";

async function mine(): Promise<{ db: Db; userId: string; email: string; affs: Aff[] } | null> {
  const user = await sessionUser().catch(() => null);
  const email = (user?.email || "").toLowerCase();
  if (!user || !email) return null;
  const db = createServerClient();
  const { data: member } = await db.from("cm_profiles").select("user_id").eq("user_id", user.id).eq("status", "active").maybeSingle();
  if (!member) return null;
  // ilike ignores case; escape its wildcards so an address only ever matches itself.
  const exact = email.replace(/[\\%_]/g, "\\$&");
  const { data } = await db.from("affiliates").select("id, master_plan_id, code, status, portal_token").ilike("email", exact);
  return { db, userId: user.id, email, affs: (data ?? []) as Aff[] };
}

async function businessName(db: Db, masterPlanId: string) {
  if (await isHousePlan(masterPlanId)) return "LifeCharter";
  const { data } = await db.from("workspaces").select("name").eq("master_plan_id", masterPlanId).order("is_default", { ascending: false }).limit(1).maybeSingle();
  return (data?.name as string) || "Partner";
}

export async function GET() {
  const me = await mine();
  if (!me) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const partnerships = await Promise.all(
    me.affs.map(async (f) => {
      const { data: ls } = await me.db.from("affiliate_links").select("id, product, code, status").eq("affiliate_id", f.id).order("created_at");
      return {
        id: f.id,
        business: await businessName(me.db, f.master_plan_id),
        status: f.status,
        link: `${SITE}/r/${f.code}`,
        links: (ls ?? []).map((l) => ({ id: l.id as string, product: l.product as string, status: l.status as string, link: `${SITE}/r/${l.code}` })),
      };
    })
  );
  return NextResponse.json({ partnerships });
}

// One email every few minutes per member is plenty.
const lastSent = new Map<string, number>();

export async function POST() {
  const me = await mine();
  if (!me) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const pages = me.affs.filter((f) => f.portal_token);
  if (!pages.length) return NextResponse.json({ error: "There is no affiliate page for this email yet." }, { status: 404 });
  if (Date.now() - (lastSent.get(me.userId) ?? 0) < 5 * 60_000) return NextResponse.json({ ok: true });

  const key = process.env.RESEND_API_KEY;
  const from = process.env.COMMUNITY_EMAIL_FROM;
  if (!key || !from) return NextResponse.json({ error: "We couldn't send the email just now." }, { status: 500 });
  const rows = await Promise.all(
    pages.map(async (f) => {
      const name = (await businessName(me.db, f.master_plan_id)).replace(/&/g, "&amp;").replace(/</g, "&lt;");
      return `<p><a href="${SITE}/a/${f.portal_token}" style="color:#2E7C83;font-weight:bold">Open your ${name} affiliate page</a></p>`;
    })
  );
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: me.email,
      subject: "Your private affiliate page",
      html: `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#1F2B3A"><p>Here is the private link to your affiliate page, with your links and your report month by month.</p>${rows.join("")}<p style="color:#56616E;font-size:13px">Keep this link to yourself: anyone who has it can see your report.</p></div>`,
    }),
  });
  if (!res.ok) {
    console.error("affiliate page email:", res.status, await res.text().catch(() => ""));
    return NextResponse.json({ error: "We couldn't send the email just now." }, { status: 500 });
  }
  lastSent.set(me.userId, Date.now());
  return NextResponse.json({ ok: true });
}
