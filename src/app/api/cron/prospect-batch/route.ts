import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { batchAccount, runChunk, sendReport, type ReportInput } from "@/lib/prospectBatch";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// The weekday prospect batch. Secured by the account's own metadata.prospectBatchToken, not a session; the token only
// allows scoring posted names onto the two batch pipelines and emailing the day's results to the saved list.
//   POST { token, action: "chunk", program: "masterclass" | "partner", rows: [{ name, url, email, facts }], dryRun? }
//   POST { token, action: "report", passedOver?, rowsLeft?, problems?, preview?, force? }
export async function POST(request: Request) {
  const b = (await request.json().catch(() => ({}))) as ReportInput & { token?: string; action?: string; program?: string; rows?: unknown[]; dryRun?: boolean };
  const db = createServerClient();
  const account = await batchAccount(db, (b.token || "").trim());
  if (!account) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (b.action === "report") return NextResponse.json(await sendReport(db, account, b));
  if (b.action === "chunk" && (b.program === "masterclass" || b.program === "partner")) {
    const r = await runChunk(db, account, b.program, Array.isArray(b.rows) ? b.rows : [], b.dryRun === true);
    return NextResponse.json(r, { status: "error" in r ? 502 : 200 });
  }
  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
