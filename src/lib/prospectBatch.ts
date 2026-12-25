import { createServerClient } from "@/lib/supabase/server";
import { readAccountKey } from "@/lib/ai/config";
import { isHousePlan } from "@/lib/housePlan";
import { stageKeyFor } from "@/lib/qualifier";
import { loadIcp, normEmail, normName, pipelineIndex, scoreAudienceRows, type AudienceRow } from "@/lib/qualifierRun";
import { boardStages, createCard, dateIn, ensureBoards } from "@/lib/dmPipeline";
import { PROGRAM_LABEL, batchEmail, type ProgramKey, type ProgramResult } from "@/lib/prospectBatchEmail";

// The weekday prospect batch (Alignment Architect's account only): a local scheduled task reads the next names from the
// saved prospect file and posts them here, 10 at a time. Nobody is read from LinkedIn and nothing is sent to a prospect.
// Each person is scored by the same first pass the Audience Qualifier uses, saved to a list for the day, and (unless
// Skip) put on the program's outreach pipeline with no follow-up task. Settings live in
// client_master_plans.metadata: prospectBatchToken, and prospectBatch { notify, reportedDay,
// programs: { masterclass: { icpId, boardId }, partner: { icpId, boardId, linkedinBoardId? } } }.
// With a linkedinBoardId, people with no email address go on that pipeline and the rest on boardId.

type Db = ReturnType<typeof createServerClient>;
export const DAILY_PER_PROGRAM = 50;
const APP_URL = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || "https://lccommandsuite.com";
const FROM = process.env.TASK_REMINDER_FROM || "LifeCharter Command Suite <reminders@lccommandsuite.com>";

type ProgramConfig = { icpId: string; boardId: string; linkedinBoardId?: string };
type Config = { notify?: string[]; reportedDay?: string; programs?: Partial<Record<ProgramKey, ProgramConfig>> };
export type BatchAccount = { planId: string; userId: string | null; tz: string; day: string; config: Config; metadata: Record<string, unknown> };

export async function batchAccount(db: Db, token: string): Promise<BatchAccount | null> {
  if (token.length < 24) return null;
  const { data: plan } = await db.from("client_master_plans").select("id, user_id, metadata").eq("metadata->>prospectBatchToken", token).maybeSingle();
  if (!plan || !(await isHousePlan(plan.id as string, db))) return null;
  const metadata = (plan.metadata as Record<string, unknown> | null) ?? {};
  const { data: prof } = await db.from("profiles").select("timezone").eq("id", plan.user_id as string).maybeSingle();
  const tz = (prof?.timezone as string | null) || "America/Denver";
  return { planId: plan.id as string, userId: (plan.user_id as string | null) ?? null, tz, day: dateIn(tz, 0), config: (metadata.prospectBatch as Config) ?? {}, metadata };
}

/** The pipeline a new person goes on: the LinkedIn one when there is no email address and the program has one. */
export const boardIdFor = (cfg: Pick<ProgramConfig, "boardId" | "linkedinBoardId">, email: string | null | undefined): string =>
  !(email ?? "").trim() && cfg.linkedinBoardId ? cfg.linkedinBoardId : cfg.boardId;
const programBoardIds = (cfg: ProgramConfig) => (cfg.linkedinBoardId ? [cfg.boardId, cfg.linkedinBoardId] : [cfg.boardId]);

const listName = (day: string, program: ProgramKey) => `Daily batch ${day} · ${PROGRAM_LABEL[program]}`;

// Everyone who asked to stop, by email and by name.
async function stoppedPeople(db: Db, planId: string) {
  const emails = new Set<string>();
  const names = new Set<string>();
  for (let from = 0; from < 100000; from += 1000) {
    const { data, error } = await db
      .from("seq_contacts")
      .select("email, first_name, last_name")
      .eq("master_plan_id", planId)
      .or("unsubscribed_at.not.is.null,tags.cs.{do-not-contact}")
      .order("id")
      .range(from, from + 999);
    // Never carry on without this list: someone who asked to stop could be added.
    if (error) throw new Error(`Do Not Contact list: ${error.message}`);
    for (const c of (data ?? []) as { email: string | null; first_name: string | null; last_name: string | null }[]) {
      if (c.email) emails.add(normEmail(c.email));
      const n = normName([c.first_name, c.last_name].filter(Boolean).join(" "));
      if (n.includes(" ")) names.add(n);
    }
    if ((data ?? []).length < 1000) break;
  }
  return { emails, names };
}

export type ChunkResult = {
  day: string;
  scored: number;
  added: number;
  passedOver: number;
  failed: number;
  used: number[]; // positions (in the rows sent) that are finished with and must not be sent again
  full: boolean; // today's 50 for this program are done
};

export async function runChunk(db: Db, a: BatchAccount, program: ProgramKey, input: unknown[], dryRun: boolean): Promise<ChunkResult | { error: string }> {
  const cfg = a.config.programs?.[program];
  if (!cfg) return { error: "This program is not set up." };
  const icp = await loadIcp(db, a.planId, cfg.icpId);
  if (!icp) return { error: "The Ideal Client Profile for this program was not found." };
  const boards = await ensureBoards(db, a.planId, "outreach");
  const places = new Map<string, { board: (typeof boards)[number]; stages: Awaited<ReturnType<typeof boardStages>> }>();
  for (const id of programBoardIds(cfg)) {
    const board = boards.find((b) => b.id === id);
    if (!board) return { error: "The pipeline for this program was not found." };
    places.set(id, { board, stages: await boardStages(db, a.planId, id) });
  }

  const str = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
  const rows: (AudienceRow & { at: number })[] = input.slice(0, 10).map((x, at) => {
    const r = (x ?? {}) as Record<string, unknown>;
    return { at, name: str(r.name, 120), url: str(r.url, 500), code: "", email: str(r.email, 200).toLowerCase(), facts: str(r.facts, 1200) };
  });

  const name = listName(a.day, program);
  const { data: lists } = await db.from("icp_audiences").select("id").eq("master_plan_id", a.planId).eq("icp_id", icp.id).eq("name", name).order("created_at").limit(1);
  let listId = (lists?.[0]?.id as string) ?? null;
  let done = 0;
  if (listId) {
    const { count } = await db.from("icp_qualifications").select("id", { count: "exact", head: true }).eq("master_plan_id", a.planId).eq("audience_id", listId);
    done = count ?? 0;
  }
  const room = Math.max(0, DAILY_PER_PROGRAM - done);
  const result: ChunkResult = { day: a.day, scored: 0, added: 0, passedOver: 0, failed: 0, used: [], full: room === 0 };
  if (!room || !rows.length) return result;

  // Pass over anyone already on any pipeline, already scored for this profile, or who asked to stop.
  // The name is checked on its own too: the file's profile links are written differently from the ones on older cards.
  const idx = await pipelineIndex(db, a.planId);
  const stopped = await stoppedPeople(db, a.planId);
  const names = rows.map((r) => r.name).filter(Boolean);
  const { data: before, error: beforeError } = await db.from("icp_qualifications").select("name").eq("master_plan_id", a.planId).eq("icp_id", icp.id).in("name", names);
  if (beforeError) return { error: "Couldn't check who was scored before." };
  const scoredBefore = new Set((before ?? []).map((q) => normName(q.name as string)));
  const fresh: typeof rows = [];
  const seen = new Set<string>();
  for (const r of rows) {
    const n = normName(r.name);
    const known =
      !n || seen.has(n) || scoredBefore.has(n) || stopped.names.has(n) || (r.email && stopped.emails.has(r.email)) ||
      idx.boardsOf({ name: r.name, email: r.email }).length > 0 || (r.url && idx.boardsOf({ url: r.url }).length > 0);
    if (known) {
      result.passedOver++;
      result.used.push(r.at);
    } else if (fresh.length < room) {
      seen.add(n);
      fresh.push(r);
    }
  }
  if (!fresh.length) return result;
  if (dryRun) {
    result.scored = fresh.length;
    result.used.push(...fresh.map((r) => r.at));
    return result;
  }

  let key = a.userId ? await readAccountKey(a.userId) : "";
  if (!key) key = process.env.OPENAI_API_KEY || process.env.openai_api_key || "";
  if (!key) return { error: "No AI key is connected." };

  if (!listId) {
    const { data, error } = await db.from("icp_audiences").insert({ master_plan_id: a.planId, icp_id: icp.id, name, total: DAILY_PER_PROGRAM }).select("id").single();
    if (error || !data) return { error: "Couldn't start today's list." };
    listId = data.id as string;
  }
  let insert: Awaited<ReturnType<typeof scoreAudienceRows>>;
  try {
    insert = await scoreAudienceRows(key, icp, a.planId, listId, "LI", fresh);
  } catch (e) {
    console.error("prospect batch score:", e);
    return { error: "Couldn't reach the AI just now." };
  }
  const { data: saved, error } = await db.from("icp_qualifications").insert(insert).select("id, name, profile_url, email, fit, level, priority, result");
  if (error || !saved) return { error: "Scored, but couldn't save those rows." };
  result.scored = saved.length;
  result.used.push(...fresh.map((r) => r.at));
  result.full = done + saved.length >= DAILY_PER_PROGRAM;

  for (const q of saved as { id: string; name: string; profile_url: string | null; email: string | null; fit: string; level: string; priority: string; result: { reason?: string } | null }[]) {
    if (q.priority === "SKIP") continue;
    const key2 = stageKeyFor(q.priority, icp.purpose);
    const place = places.get(boardIdFor(cfg, q.email));
    const stage = place?.stages.find((s) => s.key === key2);
    if (!place || !stage) { result.failed++; continue; }
    const why = (q.result?.reason ?? "").slice(0, 300);
    const notes = `[${a.day}] Qualifier: ${q.priority} priority · Fit ${q.fit}${q.level ? ` · ${q.level}` : ""}${why ? `\n${why}` : ""}`;
    // No follow-up task: a hundred a day would bury the task list.
    const r = await createCard(db, a.planId, place.board, stage, a.tz, { name: q.name, profileUrl: q.profile_url, email: q.email, platform: "LI", notes, noFollowUp: true });
    if ("error" in r || !r.card) { result.failed++; continue; }
    await db.from("dm_cards").update({ qual_priority: q.priority, qual_fit: q.fit, qual_level: q.level, qual_id: q.id }).eq("id", r.card.id).eq("master_plan_id", a.planId);
    await db.from("icp_qualifications").update({ card_id: r.card.id }).eq("id", q.id).eq("master_plan_id", a.planId);
    result.added++;
  }
  return result;
}

async function programResult(db: Db, a: BatchAccount, program: ProgramKey, passedOver: number, rowsLeft: number | null): Promise<ProgramResult | null> {
  const cfg = a.config.programs?.[program];
  if (!cfg) return null;
  const name = listName(a.day, program);
  const [{ data: boards }, { data: lists }, stages] = await Promise.all([
    db.from("pipeline_boards").select("id, name").in("id", programBoardIds(cfg)).eq("master_plan_id", a.planId),
    db.from("icp_audiences").select("id").eq("master_plan_id", a.planId).eq("icp_id", cfg.icpId).eq("name", name),
    Promise.all(programBoardIds(cfg).map((id) => boardStages(db, a.planId, id))).then((x) => x.flat()),
  ]);
  const ids = (lists ?? []).map((l) => l.id as string);
  const { data: quals } = ids.length ? await db.from("icp_qualifications").select("name, profile_url, priority, card_id").eq("master_plan_id", a.planId).in("audience_id", ids).order("name") : { data: [] };
  const q = (quals ?? []) as { name: string; profile_url: string | null; priority: string; card_id: string | null }[];
  const cardIds = q.map((x) => x.card_id).filter((x): x is string => !!x);
  const { data: cards } = cardIds.length ? await db.from("dm_cards").select("id, stage_id").eq("master_plan_id", a.planId).in("id", cardIds) : { data: [] };
  const keyOfStage = new Map(stages.map((s) => [s.id, s.key]));
  const stageOfCard = new Map(((cards ?? []) as { id: string; stage_id: string }[]).map((c) => [c.id, keyOfStage.get(c.stage_id) ?? ""]));
  const count = (p: string) => q.filter((x) => x.priority === p).length;
  const rank: Record<string, number> = { HIGH: 0, MEDIUM: 1, LOW: 2 };
  // Where the batch put them: someone already moved on from To reach out today still counts there.
  const goesTo = (x: { priority: string }) => stageKeyFor(x.priority, program === "partner" ? "partner" : "client");
  const added = q.filter((x) => x.card_id && stageOfCard.has(x.card_id));
  return {
    key: program,
    board: programBoardIds(cfg).map((id) => (boards ?? []).find((b) => b.id === id)?.name as string | undefined).filter(Boolean).join(" and ") || "the pipeline",
    listName: name,
    scored: q.length,
    high: count("HIGH"),
    medium: count("MEDIUM"),
    low: count("LOW"),
    skip: count("SKIP"),
    reachOut: added.filter((x) => goesTo(x) === "to_reach").sort((x, y) => rank[x.priority] - rank[y.priority]).map((x) => ({ name: x.name, url: x.profile_url, priority: x.priority })),
    nurture: added.filter((x) => goesTo(x) === "nurture").length,
    notAdded: q.filter((x) => x.priority !== "SKIP" && !x.card_id).map((x) => x.name),
    passedOver,
    rowsLeft,
  };
}

export type ReportInput = { passedOver?: Partial<Record<ProgramKey, number>>; rowsLeft?: Partial<Record<ProgramKey, number>>; problems?: unknown[]; force?: boolean; preview?: boolean };

export async function sendReport(db: Db, a: BatchAccount, input: ReportInput) {
  if (a.config.reportedDay === a.day && !input.force && !input.preview) return { sent: false, error: "today's results were already emailed" };
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.floor(v) : null);
  const results: ProgramResult[] = [];
  for (const p of ["masterclass", "partner"] as ProgramKey[]) {
    const r = await programResult(db, a, p, num(input.passedOver?.[p]) ?? 0, num(input.rowsLeft?.[p]));
    if (r) results.push(r);
  }
  const problems = (input.problems ?? []).filter((x): x is string => typeof x === "string").slice(0, 5).map((x) => x.slice(0, 300));
  const mail = batchEmail(a.day, results, problems, APP_URL);
  const to = (a.config.notify ?? []).filter((x) => typeof x === "string" && x.includes("@"));
  if (input.preview) return { sent: false, to, subject: mail.subject, html: mail.html };
  const key = process.env.RESEND_API_KEY;
  if (!key) return { sent: false, error: "no RESEND_API_KEY on the server" };
  if (!to.length) return { sent: false, error: "nobody on the notify list" };
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to, subject: mail.subject, html: mail.html }),
  });
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    console.error("prospect batch email:", res.status, t);
    return { sent: false, error: t.slice(0, 300) };
  }
  await db.from("client_master_plans").update({ metadata: { ...a.metadata, prospectBatch: { ...a.config, reportedDay: a.day } } }).eq("id", a.planId);
  return { sent: true, to, subject: mail.subject };
}
