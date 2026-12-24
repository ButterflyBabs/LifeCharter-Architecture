import { NextResponse } from "next/server";
import { crossOriginBlocked } from "@/lib/security";
import { isAlignmentArchitect, sessionUser } from "@/lib/authz";
import { housePlanId } from "@/lib/housePlan";
import { botToken, linkFor, startLink, unlink } from "@/lib/telegramServer";

export const dynamic = "force-dynamic";

// Settings > Integrations > Telegram. The Alignment Architect's own account only; everyone else is told nothing.
const hidden = () => NextResponse.json({ allowed: false });
const refused = () => NextResponse.json({ error: "Not available." }, { status: 403 });
const snag = (e: unknown) => {
  console.error("telegram settings:", e instanceof Error ? e.message : e);
  return NextResponse.json({ error: "Telegram couldn't be reached just now. Please try again in a minute." }, { status: 502 });
};

export async function GET() {
  if (!(await isAlignmentArchitect())) return hidden();
  const plan = await housePlanId();
  if (!plan) return hidden();
  try {
    const l = await linkFor(plan);
    return NextResponse.json({ allowed: true, ready: !!botToken(), linked: !!l?.telegram_user_id, botName: l?.bot_name ?? null, botUsername: l?.bot_username ?? null });
  } catch (e) {
    return snag(e);
  }
}

export async function POST(request: Request) {
  if (crossOriginBlocked(request) || !(await isAlignmentArchitect())) return refused();
  const [plan, user] = await Promise.all([housePlanId(), sessionUser()]);
  if (!plan || !user) return refused();
  if (!botToken()) return NextResponse.json({ error: "The bot's token isn't saved in Vercel yet." }, { status: 400 });
  try {
    return NextResponse.json(await startLink(plan, user.id));
  } catch (e) {
    return snag(e);
  }
}

export async function DELETE(request: Request) {
  if (crossOriginBlocked(request) || !(await isAlignmentArchitect())) return refused();
  const plan = await housePlanId();
  if (!plan) return refused();
  try {
    await unlink(plan);
    return NextResponse.json({ ok: true });
  } catch (e) {
    return snag(e);
  }
}
