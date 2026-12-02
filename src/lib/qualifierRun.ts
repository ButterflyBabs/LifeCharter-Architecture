import { aiClient } from "@/lib/ai/client";
import { createServerClient } from "@/lib/supabase/server";
import { normProfileUrl } from "@/lib/dmCardDuplicate";
import { ICP_COLUMNS, audiencePrompt, cleanFit, cleanPriority, shapeIcp, type Icp } from "@/lib/qualifier";

// The server-side pieces of the Qualifier that more than one route uses: the Qualifier page's own API
// (/api/qualifier) and the weekday prospect batch (/api/cron/prospect-batch).

type Db = ReturnType<typeof createServerClient>;

// A full qualification is a judgement call and writes a DM, so it gets the stronger model (about 1 to 2 cents each);
// drafting a profile and the first pass over a list use the small one.
export const QUALIFIER_MODEL = "gpt-4o-mini";

// Who is already on a pipeline. A person matches a card by profile link, by email, or by exact name (a name
// match is ignored when both have a profile link and the links differ: two people can share a name).
export type Person = { name?: string | null; url?: string | null; email?: string | null };
export const normName = (v: string | null | undefined) => (v ?? "").trim().toLowerCase().replace(/\s+/g, " ");
export const normEmail = (v: string | null | undefined) => (v ?? "").trim().toLowerCase();
const normUrl = normProfileUrl;

export async function pipelineIndex(db: Db, planId: string) {
  // Every card, page by page: the database returns at most 1,000 rows per request.
  const cards: { id?: string; stage_id?: string; board_id: string; name: string; email: string | null; profile_url: string | null }[] = [];
  for (let from = 0; from < 40000; from += 1000) {
    const { data } = await db.from("dm_cards").select("id, stage_id, board_id, name, email, profile_url").eq("master_plan_id", planId).order("id").range(from, from + 999);
    cards.push(...((data ?? []) as typeof cards));
    if ((data ?? []).length < 1000) break;
  }
  const { data: boards } = await db.from("pipeline_boards").select("id, name").eq("master_plan_id", planId);
  const boardIdList = (boards ?? []).map((b) => b.id as string);
  const { data: stageRows } = boardIdList.length ? await db.from("dm_stages").select("id, name").in("board_id", boardIdList) : { data: [] as { id: string; name: string }[] };
  const stageName = new Map((stageRows ?? []).map((x) => [x.id as string, x.name as string]));
  type C = { id?: string; stage_id?: string; board_id: string; name: string; email: string | null; profile_url: string | null };
  const byUrl = new Map<string, C[]>();
  const byEmail = new Map<string, C[]>();
  const byName = new Map<string, C[]>();
  const put = (m: Map<string, C[]>, k: string, c: C) => { if (k) m.set(k, [...(m.get(k) ?? []), c]); };
  const add = (c: C) => { put(byUrl, normUrl(c.profile_url), c); put(byEmail, normEmail(c.email), c); put(byName, normName(c.name), c); };
  for (const c of (cards ?? []) as C[]) add(c);
  const boardName = new Map((boards ?? []).map((b) => [b.id as string, b.name as string]));
  // The ids of every board this person is already on.
  const boardsOf = (p: Person): string[] => {
    const url = normUrl(p.url);
    const hits = [
      ...(byUrl.get(url) ?? []),
      ...(byEmail.get(normEmail(p.email)) ?? []),
      ...(byName.get(normName(p.name)) ?? []).filter((c) => !url || !normUrl(c.profile_url) || normUrl(c.profile_url) === url),
    ];
    return Array.from(new Set(hits.map((c) => c.board_id)));
  };
  // Their card on one pipeline (the first, if somehow there are two), so it can be moved to another step.
  const cardOn = (p: Person, boardId: string): C | null => {
    const url = normUrl(p.url);
    const hits = [
      ...(byUrl.get(url) ?? []),
      ...(byEmail.get(normEmail(p.email)) ?? []),
      ...(byName.get(normName(p.name)) ?? []).filter((c) => !url || !normUrl(c.profile_url) || normUrl(c.profile_url) === url),
    ];
    return hits.find((c) => c.board_id === boardId && c.id) ?? null;
  };
  // Every pipeline a person is on, with the step their card is in right now.
  const placed = (p: Person): { id: string; name: string; stage: string }[] => {
    const url = normUrl(p.url);
    const hits = [
      ...(byUrl.get(url) ?? []),
      ...(byEmail.get(normEmail(p.email)) ?? []),
      ...(byName.get(normName(p.name)) ?? []).filter((c) => !url || !normUrl(c.profile_url) || normUrl(c.profile_url) === url),
    ];
    const seen = new Map<string, { id: string; name: string; stage: string }>();
    for (const c of hits) if (!seen.has(c.board_id)) seen.set(c.board_id, { id: c.board_id, name: boardName.get(c.board_id) ?? "a pipeline", stage: (c.stage_id && stageName.get(c.stage_id)) || "" });
    return Array.from(seen.values());
  };
  return { boardsOf, cardOn, placed, add, names: (ids: string[]) => ids.map((id) => ({ id, name: boardName.get(id) ?? "a pipeline" })) };
}

export async function loadIcp(db: Db, planId: string, id: string): Promise<Icp | null> {
  if (!id) return null;
  const { data } = await db.from("icp_profiles").select(ICP_COLUMNS).eq("id", id).eq("master_plan_id", planId).maybeSingle();
  return data ? shapeIcp(data) : null;
}

export async function askJson(key: string, system: string, user: string, maxTokens: number, model = QUALIFIER_MODEL): Promise<Record<string, unknown> | null> {
  const openai = aiClient(key);
  const completion = await openai.chat.completions.create({
    model,
    messages: [{ role: "system", content: system }, { role: "user", content: user }],
    max_tokens: maxTokens,
    temperature: 0.3,
    response_format: { type: "json_object" },
  });
  try {
    return JSON.parse(completion.choices[0]?.message?.content?.trim() || "{}");
  } catch {
    return null;
  }
}

export type AudienceRow = { name: string; url: string; code: string; email: string; facts: string };

// Matches the AI's answers to the rows that were asked (by the row number it was given). A row with no answer comes
// back null: it must never be saved with a made-up default score.
export function answersFor(count: number, out: Record<string, unknown> | null): (Record<string, unknown> | null)[] {
  const scored = Array.isArray(out?.rows) ? (out!.rows as Record<string, unknown>[]) : [];
  return Array.from({ length: count }, (_, i) => {
    const sc = scored.find((x) => Number(x?.i) === i + 1) ?? (scored.length === count ? scored[i] : undefined);
    return sc && (sc.fit || sc.priority) ? sc : null;
  });
}

// The first pass over up to 10 rows of a list: one AI request (a second for any row it left out), then the rows to
// save in icp_qualifications. Throws when the AI can't be reached or still leaves a row unanswered.
export async function scoreAudienceRows(key: string, icp: Icp, planId: string, audienceId: string, platform: string | null, rows: AudienceRow[]) {
  const ask = async (list: AudienceRow[]) =>
    answersFor(list.length, await askJson(key, audiencePrompt(icp), list.map((r, i) => `ROW ${i + 1}\nName: ${r.name}\n${r.facts}`).join("\n\n"), 3000));
  const answers = await ask(rows);
  const missing = answers.map((x, i) => (x ? -1 : i)).filter((i) => i >= 0);
  if (missing.length) {
    const again = await ask(missing.map((i) => rows[i]));
    missing.forEach((at, i) => (answers[at] = again[i]));
  }
  if (answers.some((x) => !x)) throw new Error("the AI left some rows unanswered");
  const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  return rows.map((r, i) => {
    const sc = answers[i]!;
    const fit = cleanFit(sc.fit);
    const priority = fit === "NO" ? "SKIP" : cleanPriority(sc.priority);
    return {
      master_plan_id: planId,
      icp_id: icp.id,
      icp_name: icp.name,
      kind: "audience",
      audience_id: audienceId,
      name: r.name,
      platform,
      profile_url: r.url || null,
      link_code: r.code || null,
      email: r.email || null,
      source_text: r.facts,
      fit,
      level: str(sc.likelyLevel, 60),
      priority,
      result: { reason: str(sc.reason, 400) + (icp.purpose === "partner" && str(sc.check, 240) ? ` Check: ${str(sc.check, 240)}` : ""), likelyLevel: str(sc.likelyLevel, 60), facts: r.facts },
    };
  });
}
