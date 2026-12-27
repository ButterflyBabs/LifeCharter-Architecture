import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { IN_COMMAND, registerSeries } from "@/lib/series";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// The public sign-up for In Command: Live from the Sacred Middle. One sign-up covers every date.
export async function POST(request: Request) {
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  if (typeof b._hp === "string" && b._hp.trim()) return NextResponse.json({ ok: true });
  const s = (v: unknown) => (typeof v === "string" ? v : "");
  const volunteer = b.coachMe === true ? { decision: s(b.decision), tried: s(b.tried), nextStep: s(b.nextStep), permission: b.permission === true } : null;
  if (volunteer && !volunteer.decision.trim()) return NextResponse.json({ error: "Tell us the decision you keep circling, or untick the coaching box." }, { status: 400 });
  const r = await registerSeries(createServerClient(), IN_COMMAND, { email: s(b.email), firstName: s(b.firstName), lastName: s(b.lastName), timezone: s(b.timezone) || null, volunteer });
  if (!r.ok) return NextResponse.json({ error: r.error }, { status: 400 });
  // The join link goes to their inbox only: anyone can type someone else's address into this form.
  return NextResponse.json({ ok: true, already: r.already });
}
