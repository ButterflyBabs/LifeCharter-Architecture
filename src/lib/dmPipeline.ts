import type { SupabaseClient } from "@supabase/supabase-js";
import { zonedToUtcISO } from "@/lib/tz";
import { nowParts } from "@/lib/finance/period";
import { ensureStages } from "@/lib/sales/pipeline";
import { homeCurrency } from "@/lib/currencyServer";
import { logEvent, upsertContact } from "@/lib/crm";
import { uniqueCode } from "@/lib/affiliates";
import { usableProfileUrl } from "@/lib/dmCardDuplicate";

// Outreach pipelines: each account can have many boards (the DM pipeline is one).
// A board has its own stages, a short tag given to everyone on it, and a tag per
// stage that follows the contact from stage to stage (the old stage's tag comes off,
// the new one goes on), so their contact record always shows where they are.
// A stage's follow_up_days sets the card's follow-up date when it lands there, and
// that follow-up is a real task (replaced on every move). A "booked" stage adds a
// Sales Pipeline deal. Separate from the Sales Pipeline.

export const CARD_PLATFORMS = [
  { id: "IG", label: "Instagram" },
  { id: "FB", label: "Facebook" },
  { id: "LI", label: "LinkedIn" },
  { id: "WA", label: "WhatsApp" },
  { id: "Email", label: "Email" },
  { id: "TXT", label: "Text" },
] as const;
export const platformLabel = (id: string | null) => CARD_PLATFORMS.find((p) => p.id === id)?.label ?? "";
// The tag a contact carries so Contacts shows (and can filter by) where the conversation started.
export const platformTag = (id: string | null | undefined) => {
  const label = platformLabel(id ?? null);
  return label ? `from-${label.toLowerCase()}` : null;
};

// Stage templates for a new board.
const DM_TEMPLATE: { key: string; name: string; slug: string; followUpDays: number | null; kind: "open" | "booked" | "closed" }[] = [
  { key: "to_reach", name: "To reach out", slug: "reach-out", followUpDays: null, kind: "open" },
  { key: "connect_sent", name: "Connect request sent: waiting", slug: "connect-sent", followUpDays: 7, kind: "open" },
  { key: "sent", name: "DM sent", slug: "sent", followUpDays: 3, kind: "open" },
  { key: "followed_up", name: "Followed up (no reply yet)", slug: "followed-up", followUpDays: 5, kind: "open" },
  { key: "conversation", name: "In conversation", slug: "conversation", followUpDays: 1, kind: "open" },
  { key: "invited", name: "Invited", slug: "invited", followUpDays: 2, kind: "open" },
  { key: "booked", name: "Booked", slug: "booked", followUpDays: null, kind: "booked" },
  { key: "nurture", name: "Nurture", slug: "nurture", followUpDays: 30, kind: "open" },
  { key: "not_now", name: "Not now", slug: "not-now", followUpDays: null, kind: "closed" },
  { key: "private_contact", name: "Do not contact - private contact", slug: "private-contact", followUpDays: null, kind: "closed" },
];
const SIMPLE_TEMPLATE: typeof DM_TEMPLATE = [
  { key: "new", name: "New", slug: "new", followUpDays: 2, kind: "open" },
  { key: "in_progress", name: "In progress", slug: "in-progress", followUpDays: 7, kind: "open" },
  { key: "done", name: "Done", slug: "done", followUpDays: null, kind: "closed" },
  { key: "private_contact", name: "Do not contact - private contact", slug: "private-contact", followUpDays: null, kind: "closed" },
];
const AFFILIATE_TEMPLATE: typeof DM_TEMPLATE = [
  { key: "prospect", name: "Prospect", slug: "prospect", followUpDays: null, kind: "open" },
  { key: "sent", name: "Reached out", slug: "reached-out", followUpDays: 3, kind: "open" },
  { key: "conversation", name: "Talking", slug: "talking", followUpDays: 2, kind: "open" },
  { key: "agreement", name: "Agreement sent", slug: "agreement-sent", followUpDays: 3, kind: "open" },
  { key: "affiliate_active", name: "Active affiliate", slug: "active", followUpDays: null, kind: "closed" },
  { key: "not_now", name: "Not now", slug: "not-now", followUpDays: null, kind: "closed" },
];
// Cold email runs from a separate sender (never the Suite's own email). Follow-up dates are left off the waiting stages so a
// big upload does not make a task for every person; a reply makes one, because a reply is a real person waiting.
const COLD_EMAIL_TEMPLATE: typeof DM_TEMPLATE = [
  { key: "to_reach", name: "To email", slug: "to-email", followUpDays: null, kind: "open" },
  { key: "sent", name: "Email 1 sent", slug: "email-1-sent", followUpDays: null, kind: "open" },
  { key: "followed_up", name: "Emails 2 and 3 sent (no reply yet)", slug: "emails-2-3-sent", followUpDays: null, kind: "open" },
  { key: "conversation", name: "Replied", slug: "replied", followUpDays: 1, kind: "open" },
  { key: "invited", name: "Invited", slug: "invited", followUpDays: 2, kind: "open" },
  { key: "registered", name: "Registered", slug: "registered", followUpDays: null, kind: "open" },
  { key: "attended", name: "Attended", slug: "attended", followUpDays: 1, kind: "open" },
  { key: "no_show", name: "No-show", slug: "no-show", followUpDays: 1, kind: "open" },
  { key: "booked", name: "Consultation booked", slug: "booked", followUpDays: null, kind: "booked" },
  { key: "client", name: "Client", slug: "client", followUpDays: null, kind: "closed" },
  { key: "nurture", name: "Nurture", slug: "nurture", followUpDays: 30, kind: "open" },
  { key: "not_now", name: "Asked to stop or bounced", slug: "stopped", followUpDays: null, kind: "closed" },
  { key: "private_contact", name: "Do not contact - private contact", slug: "private-contact", followUpDays: null, kind: "closed" },
];
export const TEMPLATES = { dm: DM_TEMPLATE, simple: SIMPLE_TEMPLATE, affiliate: AFFILIATE_TEMPLATE, coldemail: COLD_EMAIL_TEMPLATE };
export type Purpose = "outreach" | "affiliate";

export const slugTag = (s: string, n = 40) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, n).replace(/-$/, "");

export type Board = { id: string; name: string; tag: string | null; sortOrder: number };
export type DmStage = { id: string; boardId: string; key: string | null; name: string; tag: string | null; followUpDays: number | null; kind: "open" | "booked" | "closed"; sortOrder: number };

type Db = SupabaseClient;

const STAGE_SEL = "id, board_id, key, name, tag, follow_up_days, kind, sort_order";
export const shapeStage = (r: Record<string, unknown>): DmStage => ({
  id: r.id as string,
  boardId: r.board_id as string,
  key: (r.key as string) ?? null,
  name: r.name as string,
  tag: (r.tag as string) ?? null,
  followUpDays: (r.follow_up_days as number | null) ?? null,
  kind: (r.kind as DmStage["kind"]) ?? "open",
  sortOrder: (r.sort_order as number) ?? 0,
});

export async function createBoard(db: Db, planId: string, name: string, tag: string | null, template: keyof typeof TEMPLATES, purpose: Purpose = "outreach"): Promise<Board | null> {
  const { data: last } = await db.from("pipeline_boards").select("sort_order").eq("master_plan_id", planId).order("sort_order", { ascending: false }).limit(1).maybeSingle();
  const { data: board } = await db
    .from("pipeline_boards")
    .insert({ master_plan_id: planId, name, tag, purpose, sort_order: ((last?.sort_order as number) ?? -1) + 1 })
    .select("id, name, tag, sort_order")
    .single();
  if (!board) return null;
  const rows = TEMPLATES[template].map((s, i) => ({
    master_plan_id: planId,
    board_id: board.id,
    key: s.key,
    name: s.name,
    tag: tag ? `${tag}-${s.slug}` : null,
    follow_up_days: s.followUpDays,
    kind: s.kind,
    sort_order: i,
  }));
  await db.from("dm_stages").insert(rows);
  return { id: board.id as string, name: board.name as string, tag: (board.tag as string) ?? null, sortOrder: board.sort_order as number };
}

// The account's boards of one purpose; the first one is made the first time
// (a DM board for outreach, the recruiting board for affiliates).
export async function ensureBoards(db: Db, planId: string, purpose: Purpose = "outreach"): Promise<Board[]> {
  const { data } = await db.from("pipeline_boards").select("id, name, tag, sort_order").eq("master_plan_id", planId).eq("purpose", purpose).order("sort_order").order("created_at");
  if (data && data.length) return data.map((b) => ({ id: b.id as string, name: b.name as string, tag: (b.tag as string) ?? null, sortOrder: b.sort_order as number }));
  const b = purpose === "affiliate" ? await createBoard(db, planId, "Affiliate recruiting", "affiliate", "affiliate", "affiliate") : await createBoard(db, planId, "DM Pipeline", "dm", "dm");
  return b ? [b] : [];
}

// Reaching "Active affiliate" makes them an affiliate (once), with their own link.
async function ensureAffiliate(db: Db, planId: string, card: { name: string; email: string | null; contact_id: string | null }) {
  if (card.contact_id) {
    const { data: have } = await db.from("affiliates").select("id").eq("master_plan_id", planId).eq("contact_id", card.contact_id).maybeSingle();
    if (have) return;
  }
  const code = await uniqueCode(db, card.name.split(/\s+/)[0] || card.name);
  await db.from("affiliates").insert({ master_plan_id: planId, contact_id: card.contact_id, name: card.name, email: card.email, code, agreement_on: new Date().toISOString().slice(0, 10) });
  if (card.contact_id) await logEvent(planId, card.contact_id, "manual", `Became an affiliate (code ${code})`, {}, db as never).catch(() => {});
}

export async function boardStages(db: Db, planId: string, boardId: string): Promise<DmStage[]> {
  const { data } = await db.from("dm_stages").select(STAGE_SEL).eq("master_plan_id", planId).eq("board_id", boardId).order("sort_order");
  return (data ?? []).map(shapeStage);
}

// Today's date in the account's zone, plus `days`.
export function dateIn(tz: string, days: number): string {
  const { year, month, day } = nowParts(tz);
  const d = new Date(Date.UTC(year, month - 1, day + days));
  return d.toISOString().slice(0, 10);
}

type Card = { id: string; board_id: string; stage_id: string; name: string; platform: string | null; contact_id: string | null; follow_up_task_id: number | null; email: string | null; handle: string | null; deal_id: string | null; script_title: string | null };

// Puts `add` tags on the contact and takes `remove` tags off (tag history records both).
export async function retagContact(db: Db, planId: string, contactId: string | null, add: (string | null)[], remove: (string | null)[]) {
  if (!contactId) return;
  const adds = add.filter(Boolean) as string[];
  const removes = (remove.filter(Boolean) as string[]).filter((t) => !adds.includes(t));
  if (!adds.length && !removes.length) return;
  const { data: c } = await db.from("seq_contacts").select("tags").eq("id", contactId).eq("master_plan_id", planId).maybeSingle();
  if (!c) return;
  const cur = (c.tags as string[]) ?? [];
  const next = Array.from(new Set([...cur.filter((t) => !removes.includes(t)), ...adds]));
  if (next.length === cur.length && next.every((t) => cur.includes(t))) return;
  await db.from("seq_contacts").update({ tags: next, tag_source: "pipeline", updated_at: new Date().toISOString() }).eq("id", contactId).eq("master_plan_id", planId);
}

// Replaces the card's follow-up task: the old one is removed if still open, and a new
// one is added when the stage has a follow-up.
export async function setFollowUp(db: Db, planId: string, card: Card, stage: DmStage, boardName: string, tz: string): Promise<{ follow_up_on: string | null; follow_up_task_id: number | null }> {
  if (card.follow_up_task_id) {
    await db.from("tasks").delete().eq("id", card.follow_up_task_id).eq("master_plan_id", planId).neq("status", "done");
  }
  if (stage.followUpDays == null) return { follow_up_on: null, follow_up_task_id: null };
  const day = dateIn(tz, stage.followUpDays);
  const who = card.handle ? `${card.name} (${card.handle})` : card.name;
  const on = platformLabel(card.platform);
  const { data: task } = await db
    .from("tasks")
    .insert({
      master_plan_id: planId,
      title: `Follow up with ${who}${on ? ` on ${on}` : ""}`.slice(0, 250),
      description: `${boardName} · ${stage.name}${card.script_title ? ` · last script: ${card.script_title}` : ""}`,
      status: stage.followUpDays === 0 ? "today" : "backlog",
      priority: "medium",
      due_at: zonedToUtcISO(day, "23:59", tz),
      due_has_time: false,
      time_kind: "deadline",
      dimension_sales: true,
    })
    .select("id")
    .single();
  return { follow_up_on: day, follow_up_task_id: (task?.id as number) ?? null };
}

// Booked: add the person to the Sales Pipeline once (first open stage).
async function bookDeal(db: Db, planId: string, card: Card, boardName: string): Promise<string | null> {
  if (card.deal_id) return card.deal_id;
  const stages = await ensureStages(db, planId);
  const target = stages.find((s) => s.kind === "open" && /discovery|booked|call/i.test(s.name)) ?? stages.find((s) => s.kind === "open");
  if (!target) return null;
  const on = platformLabel(card.platform);
  const { data } = await db
    .from("pipeline_deals")
    .insert({
      master_plan_id: planId,
      stage_id: target.id,
      contact_name: card.name,
      email: card.email,
      source: on ? `${boardName} (${on})` : boardName,
      origin: "dm_pipeline",
      currency: await homeCurrency(planId),
      stage_changed_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  return (data?.id as string) ?? null;
}

// The nurture series (5 DMs over 30 days, on every platform) for a card sitting in Nurture. Message 1 is due the day the card
// lands there; after each send the next one is due this many days later (Days 0, 7, 14, 21 and 30), and after message 5
// nothing more is scheduled.
export { NURTURE_TOTAL, NURTURE_GAP_DAYS } from "@/lib/dmSteps";
export const nurtureStepOf = (title: string | null | undefined): number | null => {
  const m = (title ?? "").match(/\bNurture (\d)\b/i);
  return m ? Number(m[1]) : null;
};

const CARD_SEL = "id, board_id, stage_id, name, platform, contact_id, follow_up_task_id, email, handle, deal_id, script_title";

// Moves a card into a stage of its board: new follow-up task, stage tags swapped on the
// contact, Booked -> deal, and a line on the contact's timeline.
export async function moveCard(db: Db, planId: string, cardId: string, stage: DmStage, boardName: string, tz: string, sortOrder?: number) {
  const { data: card } = await db.from("dm_cards").select(CARD_SEL).eq("id", cardId).eq("master_plan_id", planId).maybeSingle();
  if (!card || card.board_id !== stage.boardId) return null;
  const now = new Date().toISOString();
  const patch: Record<string, unknown> = { updated_at: now };
  if (typeof sortOrder === "number") patch.sort_order = sortOrder;
  if (card.stage_id !== stage.id) {
    const { data: from } = await db.from("dm_stages").select("tag").eq("id", card.stage_id).maybeSingle();
    Object.assign(patch, await setFollowUp(db, planId, card as Card, stage, boardName, tz), { stage_id: stage.id, stage_changed_at: now });
    if (stage.key === "sent" || stage.key === "followed_up") patch.last_contacted_at = now;
    if (stage.kind === "booked") patch.deal_id = await bookDeal(db, planId, card as Card, boardName);
    if (stage.key === "affiliate_active") await ensureAffiliate(db, planId, card as Card).catch((e) => console.error("affiliate from pipeline:", e));
    await retagContact(db, planId, card.contact_id as string | null, [stage.tag], [(from?.tag as string) ?? null]);
    if (card.contact_id) {
      await logEvent(planId, card.contact_id as string, "manual", `${boardName}: moved to ${stage.name}`, { dm_card: card.id }, db as never).catch(() => {});
    }
  }
  const { data: saved } = await db.from("dm_cards").update(patch).eq("id", cardId).eq("master_plan_id", planId).select("*").single();
  return saved;
}

// Moves a card to a stage on a DIFFERENT pipeline. Everything about the person goes with it (notes, DM history, link, score);
// the follow-up task is replaced to suit the new stage, the old pipeline's tags come off the contact and the new ones go on.
export async function moveCardToBoard(db: Db, planId: string, cardId: string, from: Board, to: Board, stage: DmStage, tz: string) {
  const { data: card } = await db.from("dm_cards").select(CARD_SEL).eq("id", cardId).eq("master_plan_id", planId).maybeSingle();
  if (!card || card.board_id !== from.id || stage.boardId !== to.id || from.id === to.id) return null;
  const now = new Date().toISOString();
  const { data: old } = await db.from("dm_stages").select("tag, name").eq("id", card.stage_id).maybeSingle();
  const patch: Record<string, unknown> = { updated_at: now, board_id: to.id, stage_id: stage.id, stage_changed_at: now };
  Object.assign(patch, await setFollowUp(db, planId, card as Card, stage, to.name, tz));
  if (stage.key === "sent" || stage.key === "followed_up") patch.last_contacted_at = now;
  if (stage.kind === "booked") patch.deal_id = await bookDeal(db, planId, card as Card, to.name);
  if (stage.key === "affiliate_active") await ensureAffiliate(db, planId, card as Card).catch((e) => console.error("affiliate from pipeline:", e));
  const { data: saved, error } = await db.from("dm_cards").update(patch).eq("id", cardId).eq("master_plan_id", planId).select("*").single();
  if (error || !saved) return null;
  // The DMs already sent stay with the person, so "2 DMs sent" still shows on the new pipeline.
  await db.from("dm_sends").update({ board_id: to.id }).eq("master_plan_id", planId).eq("card_id", cardId).then(({ error: e }) => { if (e) console.error("move-board dm_sends:", e.message); });
  const { platform } = card as { platform: string | null };
  await retagContact(db, planId, card.contact_id as string | null, [to.tag, stage.tag, platformTag(platform)], [from.tag, (old?.tag as string) ?? null]);
  if (card.contact_id) {
    await logEvent(planId, card.contact_id as string, "manual", `Moved from ${from.name}${old?.name ? ` (${old.name})` : ""} to ${to.name}: ${stage.name}`, { dm_card: card.id }, db as never).catch(() => {});
  }
  return saved;
}

// True when a card sitting in stage (curKey, curKind) may be moved forward to toKey: only forward, never out of a closed stage.
export function movesForward(curKey: string | null | undefined, curKind: string | null | undefined, toKey: string): boolean {
  if (curKind === "closed") return false;
  const rank = curKind === "booked" ? AUTO_RANK.booked : AUTO_RANK[curKey ?? ""] ?? 0;
  return (AUTO_RANK[toKey] ?? 0) > rank;
}

// Cards that move by themselves. When the Suite sees something happen to a person (they registered,
// attended, did not show, booked a consultation), every card of theirs on a board that has a stage
// with that key moves there, exactly as if it had been dragged: follow-up, tags and timeline included.
// A card only ever moves forward, and never out of a closed stage (Client, Not now, ...).
// followed_up sits between sent and conversation, so a cold email's Email 2 moves a card from "Email 1 sent" to "Emails 2 and 3 sent".
const AUTO_RANK: Record<string, number> = { to_reach: 0, connect_sent: 1, sent: 1, followed_up: 1.5, conversation: 2, invited: 3, nurture: 3, registered: 4, no_show: 5, attended: 6, booked: 7, lci_registered: 4, lci_no_show: 5, lci_attended: 6 };
// The lci_ keys are the Incubator Pipeline's own stages, so a MasterClass registration never moves an Incubator card (or the reverse).
export type AutoStageKey = "registered" | "attended" | "no_show" | "booked" | "lci_registered" | "lci_attended" | "lci_no_show";

export async function advanceCards(db: Db, planId: string, who: { contactId?: string | null; email?: string | null; cardId?: string | null }, toKey: AutoStageKey, tz = "America/Denver", dealId?: string | null): Promise<number> {
  const email = (who.email || "").trim().toLowerCase();
  if (!who.contactId && !email && !who.cardId) return 0;
  const { data: targets } = await db.from("dm_stages").select(STAGE_SEL).eq("master_plan_id", planId).eq("key", toKey);
  let moved = 0;
  for (const stage of (targets ?? []).map(shapeStage)) {
    const sel = "id, stage_id, deal_id";
    const [byCard, byContact, byEmail] = await Promise.all([
      who.cardId ? db.from("dm_cards").select(sel).eq("master_plan_id", planId).eq("board_id", stage.boardId).eq("id", who.cardId) : Promise.resolve({ data: [] }),
      who.contactId ? db.from("dm_cards").select(sel).eq("master_plan_id", planId).eq("board_id", stage.boardId).eq("contact_id", who.contactId) : Promise.resolve({ data: [] }),
      email ? db.from("dm_cards").select(sel).eq("master_plan_id", planId).eq("board_id", stage.boardId).eq("email", email) : Promise.resolve({ data: [] }),
    ]);
    const cards = new Map<string, { id: string; stage_id: string; deal_id: string | null }>();
    for (const c of [...((byCard.data ?? []) as never[]), ...((byContact.data ?? []) as never[]), ...((byEmail.data ?? []) as never[])] as { id: string; stage_id: string; deal_id: string | null }[]) cards.set(c.id, c);
    if (!cards.size) continue;
    const { data: board } = await db.from("pipeline_boards").select("name").eq("id", stage.boardId).maybeSingle();
    for (const card of Array.from(cards.values())) {
      if (card.stage_id === stage.id) continue;
      const { data: cur } = await db.from("dm_stages").select("key, kind").eq("id", card.stage_id).maybeSingle();
      if (!cur || cur.kind === "closed") continue;
      const rank = cur.kind === "booked" ? AUTO_RANK.booked : AUTO_RANK[(cur.key as string) ?? ""] ?? 0;
      if (AUTO_RANK[toKey] <= rank) continue;
      // A booking that already opened a Sales Pipeline deal: reuse it, so "booked" never makes a second one.
      if (dealId && !card.deal_id) await db.from("dm_cards").update({ deal_id: dealId }).eq("id", card.id).eq("master_plan_id", planId);
      if (await moveCard(db, planId, card.id, stage, (board?.name as string) || "Pipeline", tz)) moved++;
    }
  }
  return moved;
}

// New card in a stage (with its follow-up and tags), optionally linked to a contact.
export async function createCard(
  db: Db,
  planId: string,
  board: Board,
  stage: DmStage,
  tz: string,
  input: { name: string; handle?: string | null; profileUrl?: string | null; email?: string | null; platform: string | null; contactId?: string | null; scriptId?: string | null; scriptTitle?: string | null; notes?: string | null; noFollowUp?: boolean }
) {
  const now = new Date().toISOString();
  // Every card gets its own registration link (lccommandsuite.com/m/<code>), so the invite scripts can fill it in and a
  // sign-up moves the card to Registered. A taken code (unique clash) just draws another.
  const newCode = () => Array.from({ length: 7 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 31)]).join("");
  let card: Record<string, unknown> | null = null;
  let error: { message: string } | null = null;
  for (let attempt = 0; attempt < 3 && !card; attempt++) {
    const r = await db
      .from("dm_cards")
      .insert({
        master_plan_id: planId,
        board_id: board.id,
        stage_id: stage.id,
        contact_id: input.contactId ?? null,
        name: input.name,
        handle: input.handle ?? null,
        profile_url: usableProfileUrl(input.profileUrl),
        email: input.email ?? null,
        platform: input.platform,
        script_id: input.scriptId ?? null,
        script_title: input.scriptTitle ?? null,
        notes: input.notes ?? null,
        link_code: newCode(),
        last_contacted_at: stage.key === "sent" || stage.key === "followed_up" ? now : null,
        stage_changed_at: now,
      })
      .select("*")
      .single();
    card = (r.data as Record<string, unknown> | null) ?? null;
    error = r.error;
  }
  if (error || !card) return { error: error?.message ?? "Couldn't add them." };
  const follow = input.noFollowUp ? { follow_up_on: null, follow_up_task_id: null } : await setFollowUp(db, planId, card as Card, stage, board.name, tz);
  const extra: Record<string, unknown> = { ...follow };
  if (stage.kind === "booked") extra.deal_id = await bookDeal(db, planId, card as Card, board.name);
  if (stage.key === "affiliate_active") await ensureAffiliate(db, planId, card as Card).catch((e) => console.error("affiliate from pipeline:", e));
  const { data: saved } = await db.from("dm_cards").update(extra).eq("id", card.id).select("*").single();
  await retagContact(db, planId, input.contactId ?? null, [board.tag, stage.tag, platformTag(input.platform)], []);
  if (input.contactId) {
    await logEvent(planId, input.contactId, "manual", `${board.name}: added to ${stage.name}${input.scriptTitle ? ` · script: ${input.scriptTitle}` : ""}`, { dm_card: card.id }, db as never).catch(() => {});
  }
  return { card: saved ?? card };
}

// Someone asked to stop (or their address bounced): the same three steps as a hand-made Do Not Contact. They get a contact
// record if they had none, so every campaign and broadcast refuses them from now on.
export async function markDoNotContact(db: Db, planId: string, email: string, name: string | null): Promise<void> {
  const parts = (name ?? "").trim().split(/\s+/);
  const made = await upsertContact({ masterPlanId: planId, email, firstName: parts[0] || null, lastName: parts.slice(1).join(" ") || null, source: "cold-email-stop", tags: ["do-not-contact"] }, db).catch(() => null);
  if (!made) return;
  const now = new Date().toISOString();
  await db.from("seq_contacts").update({ unsubscribed_at: now, tag_source: "manual", updated_at: now }).eq("id", made.id).eq("master_plan_id", planId).is("unsubscribed_at", null);
  const { data: seqs } = await db.from("sequences").select("id").eq("master_plan_id", planId);
  const ids = ((seqs ?? []) as { id: string }[]).map((x) => x.id);
  if (ids.length) await db.from("sequence_enrollments").update({ status: "stopped" }).eq("contact_id", made.id).in("sequence_id", ids).in("status", ["active", "paused"]);
}

// Takes a person off a pipeline: the open follow-up task and the stage's tag come off, the card goes, and they stay in Contacts.
export async function removeCardFromPipeline(db: Db, planId: string, cardId: string): Promise<boolean> {
  const { data: card } = await db.from("dm_cards").select("id, stage_id, contact_id, follow_up_task_id").eq("id", cardId).eq("master_plan_id", planId).maybeSingle();
  if (!card) return false;
  if (card.follow_up_task_id) await db.from("tasks").delete().eq("id", card.follow_up_task_id).eq("master_plan_id", planId).neq("status", "done");
  const { data: st } = await db.from("dm_stages").select("tag").eq("id", card.stage_id).maybeSingle();
  await retagContact(db, planId, card.contact_id as string | null, [], [(st?.tag as string) ?? null]);
  await db.from("icp_qualifications").update({ card_id: null }).eq("card_id", card.id).eq("master_plan_id", planId);
  await db.from("dm_cards").delete().eq("id", card.id).eq("master_plan_id", planId);
  return true;
}
