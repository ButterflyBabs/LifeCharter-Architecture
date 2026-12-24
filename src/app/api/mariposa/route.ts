import { NextResponse } from "next/server";
import { crossOriginBlocked } from "@/lib/security";
import { resolveMasterPlanId } from "@/lib/scoring/masterPlan";
import { clearHistory } from "@/lib/ai/assistantContext";
import { askAssistant } from "@/lib/ai/converse";
import { createServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
// A reply can read several things (campaigns, an inbox) and call the model a few times: give it room.
export const maxDuration = 120;

// Ask the assistant (lib/ai/converse.ts). It answers from THIS client's own assessments, live scores
// and today's tasks, and remembers the conversation so far.
// Body: { message, page? } — page is the section of the app they're on.
export async function POST(request: Request) {
  if (crossOriginBlocked(request)) {
    return NextResponse.json({ error: "cross-origin request blocked" }, { status: 403 });
  }
  const body = await request.json().catch(() => ({}));
  const message = body?.message;
  if (!message || typeof message !== "string") {
    return NextResponse.json({ error: "message is required" }, { status: 400 });
  }
  if (message.length > 12000) {
    return NextResponse.json({ error: "message too long" }, { status: 413 });
  }
  const page = typeof body?.page === "string" ? body.page.slice(0, 60) : "";
  // What the chat shows for this message when the text sent to the assistant is long (for example an edit request).
  const shown = typeof body?.shown === "string" && body.shown.trim() ? body.shown.trim().slice(0, 300) : message;

  const { response, ...answer } = await askAssistant({ message, shown, page, tz: typeof body?.tz === "string" ? body.tz : null });
  return response ?? NextResponse.json(answer);
}

// The recent conversation, so the chat is still there when the client comes back to the page.
export async function GET() {
  const planId = await resolveMasterPlanId();
  if (!planId) return NextResponse.json({ messages: [] });
  const { data } = await createServerClient()
    .from("assistant_messages")
    .select("id, role, content, created_at")
    .eq("master_plan_id", planId)
    .is("archive_id", null)
    .order("created_at", { ascending: false })
    .limit(40);
  return NextResponse.json({
    messages: ((data ?? []) as { id: string; role: string; content: string; created_at: string }[])
      .reverse()
      // The morning briefing is asked with a long behind-the-scenes prompt; show it as a short line.
      .map((m) => (m.role === "user" && m.content.startsWith("Give me my morning briefing") ? { ...m, content: "Give me my morning briefing" } : m)),
  });
}

// Forget the conversation so far (the assessments themselves are untouched).
export async function DELETE(request: Request) {
  if (crossOriginBlocked(request)) {
    return NextResponse.json({ error: "cross-origin request blocked" }, { status: 403 });
  }
  const planId = await resolveMasterPlanId();
  if (!planId) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await clearHistory(planId);
  return NextResponse.json({ ok: true });
}
