import { NextResponse } from "next/server";
import { isAlignmentArchitect } from "@/lib/authz";
import { crossOriginBlocked } from "@/lib/security";
import { housePlanId } from "@/lib/housePlan";
import { createServerClient } from "@/lib/supabase/server";
import { cleanFeature, newFeature, type FeatureFields } from "@/lib/featureDirectory";

export const dynamic = "force-dynamic";

// The Feature Directory: the Alignment Architect's own page. GET = every entry. POST = add | update | remove | import.
const COLS = "id, name, area, location, what, ai, ai_note, updated_by, updated_at";
const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });
const gate = async () => ((await isAlignmentArchitect()) ? await housePlanId() : null);
const saved = (error: { code?: string; message: string } | null) => {
  if (!error) return NextResponse.json({ ok: true });
  if (error.code === "23505") return bad("There is already a feature with that name.", 409);
  console.error("feature-directory:", error.message);
  return bad("It didn't save. Please try again.", 500);
};

export async function GET() {
  const plan = await gate();
  if (!plan) return bad("not found", 404);
  const { data, error } = await createServerClient().from("feature_directory").select(COLS).eq("master_plan_id", plan).order("name").limit(1000);
  return error ? bad("The directory couldn't be loaded.", 500) : NextResponse.json({ features: data ?? [] });
}

export async function POST(request: Request) {
  if (crossOriginBlocked(request)) return bad("cross-origin request blocked", 403);
  const plan = await gate();
  if (!plan) return bad("not found", 404);
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const table = createServerClient().from("feature_directory");
  const stamp = { updated_by: "Babs", updated_at: new Date().toISOString() };

  if (b.action === "add") {
    const f = newFeature(b);
    return "error" in f ? bad(f.error) : saved((await table.insert({ ...f, ...stamp, master_plan_id: plan })).error);
  }
  if (b.action === "import") {
    // One time only, into an empty directory, so it can never overwrite or double what is here.
    const { count, error } = await createServerClient().from("feature_directory").select("id", { count: "exact", head: true }).eq("master_plan_id", plan);
    if (error || count === null) return bad("The directory couldn't be checked. Please try again.", 500);
    if (count) return bad("The directory already has entries, so the import is closed.", 409);
    const raw = Array.isArray(b.features) ? (b.features as Record<string, unknown>[]).slice(0, 1000) : [];
    const rows = raw.map(newFeature);
    if (!rows.length || rows.some((r) => "error" in r)) return bad("That list couldn't be read.");
    return saved((await table.insert((rows as FeatureFields[]).map((r) => ({ ...r, ...stamp, master_plan_id: plan })))).error);
  }

  const id = typeof b.id === "string" ? b.id : "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return bad("Unknown entry.");
  if (b.action === "remove") return saved((await table.delete().eq("id", id).eq("master_plan_id", plan)).error);
  if (b.action === "update") {
    const f = cleanFeature(b);
    if (f.name === "" || f.area === "") return bad("A feature needs a name and an area.");
    return saved((await table.update({ ...f, ...stamp }).eq("id", id).eq("master_plan_id", plan)).error);
  }
  return bad("Bad request.");
}
