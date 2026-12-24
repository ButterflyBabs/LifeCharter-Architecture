import { NextResponse } from "next/server";
import { waitUntil } from "@vercel/functions";
import { validSecret } from "@/lib/telegram";
import { botToken, claimUpdate, handleUpdate } from "@/lib/telegramServer";

export const dynamic = "force-dynamic";
export const maxDuration = 120; // same room as the in-app chat

// Messages and button taps from the owner's Telegram bot. Telegram proves itself with the secret header set when
// the bot was connected. It is answered at once (it repeats slow deliveries) and the work carries on after.
export async function POST(request: Request) {
  if (!validSecret(botToken(), request.headers.get("x-telegram-bot-api-secret-token"))) return new NextResponse("Forbidden", { status: 403 });
  const update = await request.json().catch(() => null);
  if (!Number.isSafeInteger(update?.update_id)) return NextResponse.json({ ok: true });
  try {
    if (!(await claimUpdate(update.update_id))) return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("telegram claim:", e);
    return NextResponse.json({ ok: false }, { status: 500 }); // Telegram will send it again
  }
  waitUntil(handleUpdate(update).catch((e) => console.error("telegram update:", e instanceof Error ? e.message : e)));
  return NextResponse.json({ ok: true });
}
