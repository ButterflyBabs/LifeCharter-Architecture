import { createServerClient } from "@/lib/supabase/server";
import * as google from "@/lib/google";
import * as microsoft from "@/lib/microsoft";
import { boardStages, moveCard, markDoNotContact, movesForward, type DmStage } from "@/lib/dmPipeline";
import { notifyReplies, recordReply, replyNotifyList, type NewReply } from "@/lib/coldEmailReplies";
import { isHousePlan } from "@/lib/housePlan";
import { isZoomConfigured, masterclassMeetingId, meetingSchedule } from "@/lib/zoom";
import { DEFAULT_FOOTER, DEFAULT_STEPS, businessDomain, classifyMessage, coldNotReady, beforeStart, daysBetween, dropExpired, dueStep, footer, inSendWindow, listUnsubscribeHeaders, localParts, matchOtherAddress, pickVariantKey, rampCap, render, replySubject, roundAudience, senderStart, stepText, varsFor, variantKeys, type ColdStep } from "@/lib/coldEmail";

type Db = ReturnType<typeof createServerClient>;
const SITE = "https://lccommandsuite.com";
const FROM_NAME = "AmiLynne Carroll"; // shown on mail sent as a domain alias; the mailbox's own name is used otherwise
const SENDABLE = ["to_reach", "sent", "followed_up"];
const MAX_PER_SENDER_PER_RUN = 2;

type Settings = { master_plan_id: string; board_id: string | null; enabled: boolean; steps: ColdStep[]; tz: string; window_start: number; window_end: number; weekdays_only: boolean; booking_url?: string | null; footer: string | null; started_on: string | null; round?: number | null; hold?: boolean | null; start_at?: string | null };
type Sender = { id: string; master_plan_id: string; account_key: string; email: string | null; daily_cap: number; paused: boolean; fail_count: number; created_at?: string; send_as?: string | null };
type CardRow = { id: string; board_id: string; stage_id: string; name: string; email: string | null; notes: string | null; link_code: string | null; card_tags?: string[] | null };

export async function coldEmailSwitchOn(db: Db): Promise<boolean> {
  const { data } = await db.from("app_settings").select("value").eq("key", "cold_email_on").maybeSingle();
  return String(data?.value ?? "").replace(/["\s]/g, "") === "true";
}

async function boardLink(db: Db, boardId: string): Promise<string> {
  const { data } = await db.from("pipeline_boards").select("personal_link_url").eq("id", boardId).maybeSingle();
  return (data?.personal_link_url as string | null) ?? "";
}

const code7 = () => Array.from({ length: 7 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 31)]).join("");

async function nextSessionLabel(): Promise<string> {
  try {
    if (!isZoomConfigured()) return "this Wednesday";
    const sch = await meetingSchedule(masterclassMeetingId());
    const o = sch.occurrences.find((x) => new Date(x.start).getTime() > Date.now() + 24 * 3600_000);
    if (!o) return "this Wednesday";
    return new Intl.DateTimeFormat("en-US", { timeZone: "America/Denver", weekday: "long", month: "long", day: "numeric" }).format(new Date(o.start));
  } catch {
    return "this Wednesday";
  }
}

// Someone who answered from an address we never wrote to: found by the subject we sent them plus their business domain or full name.
async function cardForOtherAddress(db: Db, s: Settings, m: { fromEmail: string; from: string; subject: string }): Promise<CardRow | null> {
  const subject = replySubject(m.subject);
  if (!subject || !s.board_id) return null;
  const literal = (x: string) => x.replace(/[%_\\,()"]/g, "");
  const cols = "id, board_id, stage_id, name, email, notes, link_code";
  const found = new Map<string, CardRow>();
  const base = () => db.from("dm_cards").select(cols).eq("master_plan_id", s.master_plan_id).eq("board_id", s.board_id as string).limit(20);
  const domain = businessDomain(m.fromEmail);
  const name = literal(m.from).trim();
  if (domain) for (const c of ((await base().ilike("email", `%@${literal(domain)}`)).data ?? []) as CardRow[]) found.set(c.id, c);
  if (name.includes(" ")) for (const c of ((await base().ilike("name", name)).data ?? []) as CardRow[]) found.set(c.id, c);
  if (!found.size) return null;
  const { data } = await db.from("cold_email_sends").select("card_id").in("card_id", Array.from(found.keys())).eq("subject", subject).eq("status", "sent");
  const sentTo = new Set(((data ?? []) as { card_id: string }[]).map((r) => r.card_id));
  return matchOtherAddress({ email: m.fromEmail, name: m.from }, Array.from(found.values()).filter((c) => sentTo.has(c.id)));
}

// ── Replies, stop requests and bounces ─────────────────────────────────────────────────────────────────────────────
// Replies come to the account owner's own inbox (the Reply-To on every cold email), which the Suite already reads through the
// connected Microsoft 365 account. Google restricts reading Gmail, so the sending mailboxes are never read.
async function scanReplies(db: Db, s: Settings, senders: Sender[], ownerId: string, stages: DmStage[], boardName: string, ownEmail: string) {
  const out = { replies: 0, stops: 0, bounces: 0, readable: false, fresh: [] as NewReply[] };
  if (!s.board_id || !senders.length) return out;
  const byKey = new Map(stages.map((x) => [x.key, x]));
  const stageById = new Map(stages.map((x) => [x.id, x]));
  const msToken = await microsoft.getValidAccessToken({ ownerId });
  if (!msToken) {
    for (const sd of senders) await db.from("cold_email_senders").update({ last_error: "Replies cannot be seen: connect your Microsoft 365 inbox (Settings > Integrations) so the Suite can read replies sent to your own address." }).eq("id", sd.id);
    return out;
  }
  for (const sender of [senders[0]]) {
    let msgs: Awaited<ReturnType<typeof microsoft.fetchInbox>> = [];
    try {
      msgs = await microsoft.fetchInbox(msToken, 80);
    } catch {
      await db.from("cold_email_senders").update({ last_error: "The Suite could not read your inbox just now. It will try again." }).eq("id", sender.id);
      continue;
    }
    out.readable = true;
    const { data: seenRows } = await db.from("cold_email_seen").select("message_id").eq("sender_id", sender.id).in("message_id", msgs.map((m) => m.id));
    const seen = new Set(((seenRows ?? []) as { message_id: string }[]).map((r) => r.message_id));
    const fresh = msgs.filter((m) => !seen.has(m.id) && m.fromEmail.toLowerCase() !== ownEmail.toLowerCase());
    const classified = fresh.map((m) => ({ m, c: classifyMessage({ fromEmail: m.fromEmail, subject: m.subject, preview: m.preview }, ownEmail) }));
    const emails = new Set<string>();
    for (const { m, c } of classified) {
      if (c.kind === "bounce") c.addresses.forEach((a) => emails.add(a));
      else emails.add(m.fromEmail.toLowerCase());
    }
    const cardBy = new Map<string, CardRow>();
    const list = Array.from(emails);
    for (let i = 0; i < list.length; i += 150) {
      const { data } = await db.from("dm_cards").select("id, board_id, stage_id, name, email, notes, link_code").eq("master_plan_id", s.master_plan_id).eq("board_id", s.board_id).in("email", list.slice(i, i + 150));
      for (const c of (data ?? []) as CardRow[]) if (c.email) cardBy.set(c.email.toLowerCase(), c);
    }
    for (const { m, c } of classified) {
      const kind: string = c.kind;
      let cardId: string | null = null;
      const targets: string[] = c.kind === "bounce" ? c.addresses : [m.fromEmail.toLowerCase()];
      for (const t of targets) {
        const card = cardBy.get(t) ?? (c.kind === "reply" || c.kind === "stop" ? await cardForOtherAddress(db, s, m).catch(() => null) : null);
        if (!card) continue;
        cardId = card.id;
        const cur = stageById.get(card.stage_id);
        if (c.kind === "reply" || c.kind === "stop") {
          if (await recordReply(db, s.master_plan_id, card, m, c.kind, s.tz).catch(() => false) && c.kind === "reply") {
            out.fresh.push({ cardId: card.id, name: card.name, email: m.fromEmail, subject: m.subject, text: m.preview, board: boardName });
          }
        }
        if (c.kind === "reply") {
          const to = byKey.get("conversation");
          if (to && cur && movesForward(cur.key, cur.kind, "conversation") && (await moveCard(db, s.master_plan_id, card.id, to, boardName, s.tz))) out.replies++;
        } else if (c.kind === "stop" || c.kind === "bounce") {
          const to = byKey.get("not_now");
          if (to && cur && cur.kind !== "closed") await moveCard(db, s.master_plan_id, card.id, to, boardName, s.tz);
          if (card.email) await markDoNotContact(db, s.master_plan_id, card.email, card.name);
          if (c.kind === "stop" && card.email?.toLowerCase() !== t) await markDoNotContact(db, s.master_plan_id, t, card.name);
          if (c.kind === "stop") out.stops++;
          else out.bounces++;
        }
      }
      await db.from("cold_email_seen").upsert({ sender_id: sender.id, message_id: m.id, kind, card_id: cardId }, { onConflict: "sender_id,message_id" });
    }
    await db.from("cold_email_senders").update({ scanned_at: new Date().toISOString() }).eq("master_plan_id", s.master_plan_id);
  }
  return out;
}

// ── Sends ──────────────────────────────────────────────────────────────────────────────────────────────────────────
async function sendDue(db: Db, s: Settings, senders: Sender[], ownerId: string, stages: DmStage[], boardName: string, now: Date, replyTo: string, house: boolean, repliesReadable: boolean) {
  const out = { sent: 0, failed: 0, waiting: 0, skipped: "" };
  if (!s.board_id) return out;
  if (s.hold) return { ...out, skipped: "on hold" };
  if (beforeStart(s.start_at, now)) return { ...out, skipped: "waiting for the start time" };
  // Babs's rule: nobody is written to while the Suite cannot see who has asked to stop.
  if (house && !repliesReadable) return { ...out, skipped: "replies cannot be read" };
  const round = s.round ?? 1;
  // A client's series is always their own: their emails, address and links. Babs's defaults never go out from another account.
  const links = house ? undefined : { personal: await boardLink(db, s.board_id), booking: s.booking_url ?? "" };
  if (links) {
    const problem = coldNotReady(s.steps ?? [], s.footer ?? "", links);
    if (problem) return { ...out, skipped: problem };
  }
  if (s.started_on && localParts(now, s.tz).ymd < s.started_on) return { ...out, skipped: "before the start date" };
  if (!inSendWindow(now, s.tz, s.window_start, s.window_end, s.weekdays_only)) return { ...out, skipped: "outside the send window" };
  const steps = s.steps && s.steps.length ? s.steps : house ? DEFAULT_STEPS : [];
  const sendable = stages.filter((x) => SENDABLE.includes(x.key ?? ""));
  const stageIds = sendable.map((x) => x.id);
  if (!stageIds.length || !senders.length) return { ...out, skipped: "no mailbox or no stages" };
  const cards: CardRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data } = await db.from("dm_cards").select("id, board_id, stage_id, name, email, notes, link_code, card_tags").eq("master_plan_id", s.master_plan_id).eq("board_id", s.board_id).in("stage_id", stageIds).not("email", "is", null).order("created_at").order("id").range(from, from + 999);
    const part = (data ?? []) as CardRow[];
    cards.push(...part);
    if (part.length < 1000) break;
  }
  if (!cards.length) return out;
  const sendsBy = new Map<string, { step: number; sentAt: Date; sender_id: string | null; variant: string | null }[]>();
  const lastSender = new Map<string, string>(); // the address that wrote to this person before, in any round
  const hadEarlierRound = new Set<string>();
  const stopped = new Set<string>();
  for (let i = 0; i < cards.length; i += 200) {
    const part = cards.slice(i, i + 200);
    const { data: sr } = await db.from("cold_email_sends").select("card_id, step, sent_at, sender_id, status, variant, round").in("card_id", part.map((c) => c.id));
    for (const r of (sr ?? []) as { card_id: string; step: number; sent_at: string; sender_id: string | null; status: string; variant: string | null; round: number }[]) {
      if (r.sender_id) lastSender.set(r.card_id, r.sender_id);
      if (r.round !== round) {
        if (r.round < round && r.status === "sent") hadEarlierRound.add(r.card_id);
        continue;
      }
      if (r.status === "sending" && Date.now() - new Date(r.sent_at).getTime() > 3600_000) continue; // an old unfinished claim is retried
      const list = sendsBy.get(r.card_id) ?? [];
      list.push({ step: r.step, sentAt: new Date(r.sent_at), sender_id: r.sender_id, variant: r.variant });
      sendsBy.set(r.card_id, list);
    }
    const { data: cs } = await db.from("seq_contacts").select("email, tags, unsubscribed_at").eq("master_plan_id", s.master_plan_id).in("email", part.map((c) => (c.email as string).toLowerCase()));
    for (const c of (cs ?? []) as { email: string; tags: string[] | null; unsubscribed_at: string | null }[]) if (c.unsubscribed_at || (c.tags ?? []).includes("do-not-contact")) stopped.add(c.email.toLowerCase());
  }
  const due: { card: CardRow; step: number; firstTime: boolean }[] = [];
  for (const c of cards) {
    if (!c.email || stopped.has(c.email.toLowerCase())) continue;
    // A later round is written to people who had the one before, plus those tagged for its first-time wording; anyone else new waits.
    const audience = roundAudience(round, hadEarlierRound.has(c.id), c.card_tags, steps);
    if (!audience) continue;
    const step = dueStep(sendsBy.get(c.id) ?? [], steps, now, s.tz);
    if (step !== null) due.push({ card: c, step, firstTime: audience === "first-time" });
  }
  // Finish people already started before beginning new ones; within a step, first-timers, then cards tagged send-first (the best fit for the event) go ahead of the rest.
  const first = (c: CardRow) => ((c.card_tags ?? []).includes("send-first") ? 1 : 0);
  due.sort((a, b) => b.step - a.step || Number(b.firstTime) - Number(a.firstTime) || first(b.card) - first(a.card));
  if (!due.length) return out;

  const { ymd, hour } = localParts(now, s.tz);
  const sinceMidnight = new Date(now.getTime() - (hour * 60 + now.getUTCMinutes()) * 60_000);
  const left = new Map<string, number>();
  const perRun = new Map<string, number>();
  for (const sd of senders) {
    const { count } = await db.from("cold_email_sends").select("id", { count: "exact", head: true }).eq("sender_id", sd.id).gte("sent_at", sinceMidnight.toISOString());
    left.set(sd.id, Math.max(0, rampCap(daysBetween(senderStart(s.started_on, sd.created_at, s.tz), ymd), sd.daily_cap) - (count ?? 0)));
    perRun.set(sd.id, 0);
  }
  const keys = variantKeys(steps);
  const session = house ? await nextSessionLabel() : "";
  const stageByKey = new Map(stages.map((x) => [x.key, x]));
  const tokens = new Map<string, string | null>();
  for (const { card, step, firstTime } of due) {
    const prior = (sendsBy.get(card.id) ?? []).find((x) => x.sender_id)?.sender_id ?? lastSender.get(card.id) ?? null;
    const usable = (sd: Sender) => (left.get(sd.id) ?? 0) > 0 && (perRun.get(sd.id) ?? 0) < MAX_PER_SENDER_PER_RUN;
    const sender = senders.find((x) => x.id === prior && usable(x)) ?? senders.filter(usable).sort((a, b) => (left.get(b.id) ?? 0) - (left.get(a.id) ?? 0))[0];
    if (!sender) {
      out.waiting++;
      continue;
    }
    if (!tokens.has(sender.id)) tokens.set(sender.id, await google.getValidAccessToken({ ownerId, accountKey: sender.account_key }));
    const token = tokens.get(sender.id);
    if (!token || !sender.email) {
      left.set(sender.id, 0);
      continue;
    }
    let linkCode = card.link_code;
    if (!linkCode) {
      linkCode = code7();
      await db.from("dm_cards").update({ link_code: linkCode }).eq("id", card.id);
    }
    // The letter this person was given at Email 1 stays with them; someone started before the variants existed gets one now.
    // First-timers get their own wording, so they carry no letter and stay out of the comparison.
    const letter = firstTime ? null : keys.length ? ((sendsBy.get(card.id) ?? []).find((x) => x.variant)?.variant ?? pickVariantKey(card.id, keys)) : null;
    const claim = await db.from("cold_email_sends").insert({ master_plan_id: s.master_plan_id, card_id: card.id, step, round, sender_id: sender.id, to_email: card.email, status: "sending", ...(letter ? { variant: letter } : {}) });
    if (claim.error) continue; // someone else (or an earlier run) has this step
    const vars = varsFor({ name: card.name, notes: card.notes, link_code: linkCode }, session, links);
    const text = (firstTime && steps[step].firstTime) || stepText(steps[step], letter, keys);
    const subject = render(text.subject, vars);
    const body = render(dropExpired(text.body, steps[step], ymd), vars) + footer(s.footer || (house ? DEFAULT_FOOTER : ""), `${SITE}/unsubscribe?c=${linkCode}`);
    try {
      const r = await google.sendEmail(token, { to: card.email as string, subject, body, extraHeaders: [...(sender.send_as ? [`From: ${FROM_NAME} <${sender.send_as}>`] : []), ...listUnsubscribeHeaders(`${SITE}/api/cold-unsubscribe?c=${linkCode}`, replyTo), `Reply-To: ${replyTo}`] });
      await db.from("cold_email_sends").update({ status: "sent", subject, message_id: r.id, thread_id: r.threadId, sent_at: new Date().toISOString() }).eq("card_id", card.id).eq("step", step).eq("round", round);
      await db.from("cold_email_senders").update({ fail_count: 0, last_error: null }).eq("id", sender.id);
      const to = stageByKey.get(step === 0 ? "sent" : "followed_up");
      const cur = stages.find((x) => x.id === card.stage_id);
      if (to && cur && to.id !== cur.id && movesForward(cur.key, cur.kind, to.key as string)) await moveCard(db, s.master_plan_id, card.id, to, boardName, s.tz);
      out.sent++;
      left.set(sender.id, (left.get(sender.id) ?? 1) - 1);
      perRun.set(sender.id, (perRun.get(sender.id) ?? 0) + 1);
    } catch (e) {
      await db.from("cold_email_sends").delete().eq("card_id", card.id).eq("step", step).eq("round", round).eq("status", "sending");
      const fails = sender.fail_count + 1;
      sender.fail_count = fails;
      await db.from("cold_email_senders").update({ fail_count: fails, last_error: String(e).slice(0, 300), paused: fails >= 3 ? true : sender.paused }).eq("id", sender.id);
      if (fails >= 3) left.set(sender.id, 0);
      out.failed++;
    }
  }
  return out;
}

export async function runColdEmail(now = new Date()) {
  const db = createServerClient();
  if (!(await coldEmailSwitchOn(db))) return { skipped: "switch off" };
  const { data: all } = await db.from("cold_email_settings").select("*").eq("enabled", true);
  const results: Record<string, unknown>[] = [];
  for (const row of (all ?? []) as Settings[]) {
    const { data: plan } = await db.from("client_master_plans").select("user_id, client_email").eq("id", row.master_plan_id).maybeSingle();
    const ownerId = plan?.user_id as string | undefined;
    const replyTo = ((plan?.client_email as string | null) ?? "").toLowerCase();
    if (!ownerId || !row.board_id || !replyTo) continue;
    const house = await isHousePlan(row.master_plan_id, db);
    const { data: sd } = await db.from("cold_email_senders").select("*").eq("master_plan_id", row.master_plan_id).eq("paused", false);
    const senders = (sd ?? []) as Sender[];
    const { data: board } = await db.from("pipeline_boards").select("name").eq("id", row.board_id).maybeSingle();
    const stages = await boardStages(db, row.master_plan_id, row.board_id);
    const boardName = (board?.name as string) || "Cold Email";
    const scan = await scanReplies(db, row, senders, ownerId, stages, boardName, replyTo);
    if (scan.fresh.length) {
      const { data: meta } = await db.from("client_master_plans").select("metadata").eq("id", row.master_plan_id).maybeSingle();
      await notifyReplies(replyNotifyList(meta?.metadata, house, replyTo), scan.fresh).catch((e) => console.error("cold reply notify:", e));
    }
    const send = await sendDue(db, row, senders, ownerId, stages, boardName, now, replyTo, house, scan.readable);
    results.push({ plan: row.master_plan_id, scan: { replies: scan.replies, stops: scan.stops, bounces: scan.bounces }, send });
  }
  return { results };
}
