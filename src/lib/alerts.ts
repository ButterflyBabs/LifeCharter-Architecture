import { createServerClient } from "@/lib/supabase/server";
import { reminderLeadFor, minutesUntil, inMinutes, ownerTimezone, upcomingRecurringToday } from "@/lib/taskReminders";
import { ownOnlyMemberLogins } from "@/lib/remindersServer";
import { DIMENSION_LABEL } from "@/lib/scoring/dimensionModel";
import { occurrences, type CallRow } from "@/lib/accountabilityCalls";
import { formatMoney } from "@/lib/currency";
import { homeCurrency } from "@/lib/currencyServer";

// The Suite's alerts: what needs the owner's attention right now, derived from
// their own live data. The bell shows them; the daily alert email sends the
// important ones (EMAIL_WORTHY) once each. Every rule is best-effort — a failure
// in one never blocks the others.

export interface Derived {
  nkey: string;
  type: string;
  title: string;
  body: string;
  href: string;
}

// Synthesize the current set of "derived" notifications from live business
// state. Each has a stable nkey so read/dismissed state persists. Every source
// is best-effort — a failure in one never blocks the others.
export async function deriveNotifications(
  supabase: ReturnType<typeof createServerClient>,
  masterPlanId: string
): Promise<Derived[]> {
  const out: Derived[] = [];
  const nowIso = new Date().toISOString();

  // 1. Uncategorized expenses → tax accuracy.
  try {
    const { data } = await supabase
      .from("finance_entries")
      .select("id, category")
      .eq("master_plan_id", masterPlanId)
      .eq("type", "expense");
    const uncat = (data || []).filter(
      (e: { category: string | null }) => !e.category || !String(e.category).trim()
    ).length;
    if (uncat > 0) {
      out.push({
        nkey: "uncat-expenses",
        type: "warning",
        title: `${uncat} expense${uncat === 1 ? "" : "s"} need categorizing`,
        body: "Categorize these before your next estimated-tax calculation for an accurate number.",
        href: "/finance/tax",
      });
    }
  } catch {
    /* best effort */
  }

  // 2. Operational pillars that score in the Survival phase (scored by the Suite, not set by hand).
  try {
    const { gatherAndCompute } = await import("@/lib/scoring/gather");
    const scored = await gatherAndCompute(masterPlanId);
    for (const p of scored.pillars) {
      if (p.score !== null && p.score <= 40) {
        out.push({
          nkey: `pillar-attn:${p.key}`,
          type: "action",
          title: `${p.name} needs attention`,
          body: `This operational pillar scores ${p.score}/100 (Survival). Open Operations to see what is lifting or lowering it, and take one step.`,
          href: "/operations",
        });
      }
    }
  } catch {
    /* best effort */
  }

  // 3. Tasks due today or overdue (not done).
  try {
    const { data } = await supabase
      .from("tasks")
      .select("id, title, status, due_at, due_date")
      .eq("master_plan_id", masterPlanId)
      .neq("status", "done")
      .is("archived_at", null);
    const due = (data || []).filter((t: { due_at: string | null; due_date: string | null }) => {
      const d = t.due_at || t.due_date;
      return d ? new Date(d).getTime() <= Date.now() : false;
    });
    if (due.length > 0) {
      out.push({
        nkey: "tasks-due",
        type: "action",
        title: `${due.length} task${due.length === 1 ? "" : "s"} due`,
        body:
          due.length === 1
            ? `"${String((due[0] as { title: string }).title).slice(0, 60)}" is due.`
            : "You have tasks due today or overdue — knock them out.",
        href: "/tasks",
      });
    }
  } catch {
    /* best effort */
  }

  // 3b. Deadline reminders: timed tasks coming up within the client's lead time.
  try {
    const lead = await reminderLeadFor(masterPlanId);
    const nowMs = Date.now();
    const { data } = await supabase
      .from("tasks")
      .select("id, title, due_at, time_kind")
      .eq("master_plan_id", masterPlanId)
      .eq("due_has_time", true)
      .neq("status", "done")
      .is("archived_at", null)
      .gt("due_at", new Date(nowMs).toISOString())
      .lte("due_at", new Date(nowMs + lead * 60000).toISOString());
    for (const t of (data || []) as { id: number; title: string; due_at: string; time_kind: string }[]) {
      const mins = Math.max(1, minutesUntil(t.due_at));
      out.push({
        nkey: `task-soon-${t.id}-${new Date(t.due_at).getTime()}`,
        type: "action",
        title: t.time_kind === "scheduled" ? `Starts in ${inMinutes(mins)}` : `Due in ${inMinutes(mins)}`,
        body: `"${String(t.title).slice(0, 80)}"`,
        href: "/tasks",
      });
    }
    // Timed recurring tasks due today, still open, coming up within the lead time.
    const tz = await ownerTimezone(masterPlanId);
    for (const r of await upcomingRecurringToday(masterPlanId, tz)) {
      if (new Date(r.dueAt).getTime() > nowMs + lead * 60000) continue;
      const mins = Math.max(1, minutesUntil(r.dueAt));
      out.push({
        nkey: `rtask-soon-${r.id}-${r.today}`,
        type: "action",
        title: r.timeKind === "scheduled" ? `Starts in ${inMinutes(mins)}` : `Due in ${inMinutes(mins)}`,
        body: `"${r.title.slice(0, 80)}" (recurring)`,
        href: "/",
      });
    }
  } catch {
    /* best effort */
  }

  // 4. Follow-ups that are due (tasks with a followup.dueAt in the past).
  try {
    const { data } = await supabase
      .from("tasks")
      .select("id, title, followup, status")
      .eq("master_plan_id", masterPlanId)
      .neq("status", "done")
      .is("archived_at", null);
    const dueFollowups = (data || []).filter((t: { followup: unknown }) => {
      const f = t.followup as { dueAt?: string; nextAt?: string } | null;
      const at = f?.dueAt || f?.nextAt;
      return at ? new Date(at).getTime() <= Date.now() : false;
    });
    if (dueFollowups.length > 0) {
      out.push({
        nkey: "followups-due",
        type: "action",
        title: `${dueFollowups.length} follow-up${dueFollowups.length === 1 ? "" : "s"} ready`,
        body: "Contacts are due for a follow-up — reach out while you're top of mind.",
        href: "/daily-compass",
      });
    }
  } catch {
    /* best effort */
  }

  // 5. Alignment score dropped since a week or more ago.
  try {
    const { data } = await supabase
      .from("client_score_snapshots")
      .select("id, overall, domains, created_at")
      .eq("master_plan_id", masterPlanId)
      .order("created_at", { ascending: false })
      .limit(40);
    const snaps = (data || []) as { id: string; overall: number | null; domains: Record<string, number> | null; created_at: string }[];
    const latest = snaps[0];
    const weekAgo = latest ? new Date(latest.created_at).getTime() - 7 * 86400000 : 0;
    const prior = snaps.find((s) => new Date(s.created_at).getTime() <= weekAgo);
    if (latest && prior && latest.overall !== null && prior.overall !== null) {
      const drop = prior.overall - latest.overall;
      const dims = Object.entries(latest.domains || {})
        .map(([k, v]) => ({ k, d: (prior.domains?.[k] ?? v) - v }))
        .filter((x) => x.d >= 8)
        .sort((a, b) => b.d - a.d)
        .slice(0, 3);
      if (drop >= 5 || dims.length) {
        out.push({
          nkey: `score-drop:${latest.id}`,
          type: "warning",
          title: drop >= 5 ? `Your alignment score dropped ${drop} points` : "Part of your alignment slipped",
          body: dims.length
            ? `Biggest drops: ${dims.map((x) => `${(DIMENSION_LABEL as Record<string, string>)[x.k] || x.k} (−${x.d})`).join(", ")}. Worth a look before it becomes a pattern.`
            : `From ${prior.overall} to ${latest.overall} since ${new Date(prior.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}.`,
          href: "/progress",
        });
      }
    }
  } catch {
    /* best effort */
  }

  // 6. Plan goals marked "slipped".
  try {
    const { data: plans } = await supabase.from("client_plans").select("id").eq("master_plan_id", masterPlanId).eq("status", "active");
    const ids = ((plans || []) as { id: string }[]).map((p) => p.id);
    if (ids.length) {
      const { data } = await supabase.from("client_plan_goals").select("id, title").in("plan_id", ids).eq("status", "slipped");
      const slipped = (data || []) as { id: string; title: string }[];
      if (slipped.length) {
        out.push({
          nkey: `goals-slipped:${slipped.map((g) => g.id).sort().join(",").slice(0, 180)}`,
          type: "warning",
          title: slipped.length === 1 ? "A plan goal has slipped" : `${slipped.length} plan goals have slipped`,
          body: slipped.length === 1 ? `"${slipped[0].title.slice(0, 80)}" — reset the target or the next step.` : "Reset the targets or choose the next step for each.",
          href: "/planning",
        });
      }
    }
  } catch {
    /* best effort */
  }

  // 7. Pipeline: overdue next steps, and a pipeline that has gone quiet.
  try {
    const { data } = await supabase
      .from("pipeline_deals")
      .select("id, contact_name, next_step_due, updated_at")
      .eq("master_plan_id", masterPlanId)
      .is("closed_at", null);
    const open = (data || []) as { id: string; contact_name: string | null; next_step_due: string | null; updated_at: string }[];
    const today = new Date().toISOString().slice(0, 10);
    const overdue = open.filter((d) => d.next_step_due && d.next_step_due < today);
    if (overdue.length) {
      out.push({
        nkey: `deals-next-step:${today}`,
        type: "action",
        title: overdue.length === 1 ? "A deal's next step is overdue" : `${overdue.length} deals have an overdue next step`,
        body: overdue.length === 1 && overdue[0].contact_name ? `${overdue[0].contact_name} is waiting on you.` : "Move them forward or update the next step.",
        href: "/sales/pipeline",
      });
    }
    const newest = open.reduce((m, d) => Math.max(m, new Date(d.updated_at).getTime()), 0);
    if (open.length && Date.now() - newest > 14 * 86400000) {
      out.push({
        nkey: `pipeline-quiet:${new Date(newest).toISOString().slice(0, 10)}`,
        type: "warning",
        title: "Your pipeline has gone quiet",
        body: `None of your ${open.length} open deal${open.length === 1 ? "" : "s"} has moved in two weeks.`,
        href: "/sales/pipeline",
      });
    }
  } catch {
    /* best effort */
  }

  // 8. Rhythm: the monthly Quick Pulse check-in is due.
  try {
    const { data } = await supabase
      .from("quick_pulse_checkins")
      .select("created_at")
      .eq("master_plan_id", masterPlanId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const last = (data as { created_at: string } | null)?.created_at;
    if (last && Date.now() - new Date(last).getTime() > 30 * 86400000) {
      const dueOn = new Date(new Date(last).getTime() + 30 * 86400000).toISOString().slice(0, 10);
      out.push({
        nkey: `rhythm:quick_pulse:${dueOn}`,
        type: "action",
        title: "Your monthly Quick Pulse is due",
        body: "Five minutes keeps your scores and trend line current.",
        href: "/assessments/quick-pulse-checkin",
      });
    }
  } catch {
    /* best effort */
  }

  // 9. Bills due in the next 3 days (or overdue) that aren't on autopay.
  try {
    const { data } = await supabase
      .from("finance_bills")
      .select("id, name, amount, currency, next_due, autopay")
      .eq("master_plan_id", masterPlanId)
      .eq("active", true)
      .eq("autopay", false)
      .lte("next_due", new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10));
    const today = new Date().toISOString().slice(0, 10);
    // Each bill in its own currency (whole dollars, as before).
    const home = (data || []).length ? await homeCurrency(masterPlanId, supabase) : "usd";
    for (const b of (data || []) as { id: string; name: string; amount: number | null; currency: string | null; next_due: string }[]) {
      const late = b.next_due < today;
      const [y, m, d] = b.next_due.split("-").map(Number);
      const when = new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
      out.push({
        nkey: `bill-due:${b.id}:${b.next_due}`,
        type: late ? "warning" : "action",
        title: late ? `${b.name} is overdue` : `${b.name} is due ${b.next_due === today ? "today" : when}`,
        body: `${b.amount ? `${formatMoney(Math.round(Number(b.amount)), b.currency ?? home, { home, cents: false })} · ` : ""}${late ? `was due ${when}. ` : ""}Mark it paid on your Bills calendar once it's done.`,
        href: "/finance/bills",
      });
    }
  } catch {
    /* best effort */
  }

  // 10. The weekly review is due (Fri–Mon) and the monthly one at month's turn.
  try {
    const tz = await ownerTimezone(masterPlanId);
    const local = new Date(new Date().toLocaleString("en-US", { timeZone: tz }));
    const dow = local.getDay(); // 0 Sun … 6 Sat
    const dom = local.getDate();
    const { periodFor } = await import("@/lib/reviews");
    const checks: { cadence: "weekly" | "monthly"; on: boolean }[] = [
      { cadence: "weekly", on: dow === 5 || dow === 6 || dow === 0 || dow === 1 },
      { cadence: "monthly", on: dom <= 5 || dom >= new Date(local.getFullYear(), local.getMonth() + 1, 0).getDate() - 1 },
    ];
    for (const c of checks) {
      if (!c.on) continue;
      const p = periodFor(c.cadence, tz);
      const { data } = await supabase
        .from("business_reviews")
        .select("id")
        .eq("master_plan_id", masterPlanId)
        .eq("cadence", c.cadence)
        .eq("period_start", p.start)
        .eq("status", "completed")
        .maybeSingle();
      if (!data) {
        out.push({
          nkey: `review-due:${c.cadence}:${p.start}`,
          type: "action",
          title: c.cadence === "weekly" ? "Your weekly review is ready" : "Your monthly review is ready",
          body: `${p.label}: ten minutes to see how it went and choose your three tasks for next ${c.cadence === "weekly" ? "week" : "month"}.`,
          href: `/planning/review${c.cadence === "monthly" ? "?cadence=monthly" : ""}`,
        });
      }
    }
  } catch {
    /* best effort */
  }

  // 11. Legal & compliance renewals due within 14 days (or overdue).
  try {
    const { LEGAL_ITEMS } = await import("@/lib/legalChecklist");
    const { data } = await supabase
      .from("legal_checklist")
      .select("item_key, due_date, status, custom_title")
      .eq("master_plan_id", masterPlanId)
      .not("due_date", "is", null)
      .neq("status", "na")
      .lte("due_date", new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10));
    const today = new Date().toISOString().slice(0, 10);
    for (const r of (data || []) as { item_key: string; due_date: string; custom_title: string | null }[]) {
      const title = LEGAL_ITEMS.find((i) => i.key === r.item_key)?.title ?? r.custom_title ?? "A compliance item";
      out.push({
        nkey: `legal-due:${r.item_key}:${r.due_date}`,
        type: r.due_date < today ? "warning" : "action",
        title: r.due_date < today ? `Overdue: ${title}` : `Coming due ${r.due_date}: ${title}`,
        body: "Renew or file it, then update the date on your Legal & Compliance checklist.",
        href: "/compliance",
      });
    }
  } catch {
    /* best effort */
  }

  // 11b. A team member's access ends within 2 days (a contractor, advisor or reviewer given a last day in Settings > Team).
  // The key carries the date, so choosing a new last day brings a fresh reminder.
  try {
    const { accessDaysLeft, accessEndOf } = await import("@/lib/teamRoles");
    const { data: spaces } = await supabase.from("workspaces").select("id").eq("master_plan_id", masterPlanId);
    const spaceIds = ((spaces || []) as { id: string }[]).map((w) => w.id);
    if (spaceIds.length) {
      const { data: members } = await supabase.from("workspace_members").select("id, name, email, permissions").in("workspace_id", spaceIds).neq("status", "removed");
      for (const m of (members || []) as { id: string; name: string | null; email: string | null; permissions: unknown }[]) {
        const left = accessDaysLeft(m.permissions);
        const end = accessEndOf(m.permissions);
        if (left === null || left > 2 || !end) continue;
        const who = (m.name || m.email || "A team member").trim();
        const day = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${end.on}T12:00:00Z`));
        out.push({
          nkey: `access-ends:${m.id}:${end.on}`,
          type: "action",
          title: left === 0 ? `${who}'s access ends today` : `${who}'s access ends in ${left} day${left === 1 ? "" : "s"}`,
          body: `Their last day is ${day}. After it they are signed out of everything. To keep them on, choose a new last day (or No end date) under Settings > Team.`,
          href: "/settings",
        });
      }
    }
  } catch {
    /* best effort */
  }

  // 12. Accountability Partner: encouragement, nudges, "I'm stuck" requests, a partner's wins and
  // reminders waiting for you, plus an invitation from another Suite client. They leave the
  // bell once you've opened the page (that marks them read there).
  try {
    const { data: parts } = await supabase
      .from("accountability_partnerships")
      .select("id, a_plan_id, b_plan_id, a_name, b_name, status")
      .or(`a_plan_id.eq.${masterPlanId},b_plan_id.eq.${masterPlanId}`)
      .neq("status", "ended");
    const rows = (parts || []) as { id: string; a_plan_id: string; b_plan_id: string | null; a_name: string; b_name: string; status: string }[];
    const mine = new Map(rows.map((p) => [p.id, { side: p.a_plan_id === masterPlanId ? "a" : "b", partner: ((p.a_plan_id === masterPlanId ? p.b_name : p.a_name) || "Your partner").trim().split(/\s+/)[0] || "Your partner" }]));
    for (const p of rows) {
      if (p.b_plan_id === masterPlanId && p.status === "invited") {
        out.push({ nkey: `acc-invite:${p.id}`, type: "action", title: `${(p.a_name || "Someone").trim().split(/\s+/)[0]} invited you to be accountability partners`, body: "Open Accountability Partner to say yes, or not right now.", href: "/accountability" });
      }
    }
    if (rows.length) {
      // Calls: a request waiting on my answer, and a confirmed call starting within the hour.
      const { data: calls } = await supabase
        .from("accountability_calls")
        .select("*")
        .in("partnership_id", rows.filter((p) => p.status === "active").map((p) => p.id))
        .in("status", ["proposed", "confirmed"]);
      const nowD = new Date();
      for (const c of (calls || []) as CallRow[]) {
        const m = mine.get(c.partnership_id);
        if (!m) continue;
        const occ = occurrences(c, nowD, 1)[0];
        if (!occ) continue;
        const when = new Intl.DateTimeFormat("en-US", { timeZone: c.tz, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(occ.start);
        if (c.status === "proposed" && c.proposed_by !== m.side) {
          out.push({ nkey: `acc-call:${c.id}`, type: "action", title: `${m.partner} wants to set up a call`, body: `${c.title}, ${when}. Say yes or suggest another time.`, href: "/accountability" });
        } else if (c.status === "confirmed") {
          const mins = Math.round((occ.start.getTime() - nowD.getTime()) / 60_000);
          if (mins <= 60 && mins > -c.duration_min) {
            out.push({ nkey: `acc-callsoon:${c.id}:${occ.localDate}`, type: "action", title: mins > 0 ? `Call with ${m.partner} in ${mins} minute${mins === 1 ? "" : "s"}` : `Your call with ${m.partner} is happening now`, body: c.location ? `${c.title}. ${c.location}` : c.title, href: "/accountability" });
          }
        }
      }
      const { data: nudges } = await supabase
        .from("accountability_nudges")
        .select("id, partnership_id, from_side, to_side, kind, message")
        .in("partnership_id", rows.map((p) => p.id))
        .is("read_at", null)
        .order("created_at", { ascending: false })
        .limit(40);
      let n = 0;
      for (const x of (nudges || []) as { id: string; partnership_id: string; from_side: string; to_side: string; kind: string; message: string }[]) {
        const m = mine.get(x.partnership_id);
        if (!m || x.to_side !== m.side || n >= 10) continue;
        n++;
        const name = m.partner;
        const system = x.from_side === "system";
        const title = system
          ? x.kind === "celebrate" ? "A win to celebrate" : "Accountability reminder"
          : x.kind === "stuck" ? `${name} is stuck and asked for support`
          : x.kind === "nudge" ? `${name} sent you a nudge`
          : x.kind === "encourage" ? `${name} sent you encouragement`
          : x.kind === "inspire" ? `${name} sent you some inspiration`
          : x.kind === "support" ? `${name} is offering support`
          : x.kind === "celebrate" ? `${name} is celebrating you`
          : `${name} sent you a note`;
        out.push({ nkey: `acc-nudge:${x.id}`, type: x.kind === "stuck" || x.kind === "nudge" || x.kind === "reminder" ? "action" : x.kind === "celebrate" ? "success" : "info", title, body: x.message.slice(0, 220), href: "/accountability" });
      }
    }
  } catch {
    /* best effort */
  }

  // A subscription payment that did not go through: the card needs updating (the webhook sets past_due).
  try {
    const { data: owner } = await supabase.from("client_master_plans").select("user_id").eq("id", masterPlanId).maybeSingle();
    if (owner?.user_id) {
      const { data: prof } = await supabase.from("profiles").select("subscription_status").eq("id", owner.user_id).maybeSingle();
      if (prof?.subscription_status === "past_due") {
        out.push({
          nkey: "payment-past-due",
          type: "action",
          title: "Your last payment didn't go through",
          body: "Your card was declined. Update it under Settings > Billing > Manage billing so your plan keeps running without interruption.",
          href: "/settings?tab=billing",
        });
      }
    }
  } catch {
    /* best effort */
  }

  // Calendar connections that stopped working (Google or Microsoft): booking pages show no times until reconnected.
  try {
    const { data: hosts } = await supabase.from("booking_hosts").select("id, name").eq("master_plan_id", masterPlanId);
    const ids = (hosts ?? []).map((h) => h.id as string);
    if (ids.length) {
      const { data: broken } = await supabase.from("booking_connections").select("id, host_id, provider, email, broken_reason").in("host_id", ids).not("broken_at", "is", null);
      const name = new Map((hosts ?? []).map((h) => [h.id as string, h.name as string]));
      for (const c of (broken ?? []) as { id: string; host_id: string; provider: string; email: string | null; broken_reason: string | null }[]) {
        out.push({
          nkey: `calendar-broken:${c.id}`,
          type: "action",
          title: `Reconnect the ${c.provider === "google" ? "Google" : "Microsoft"} calendar${c.email ? ` (${c.email})` : ""}`,
          body: `${c.broken_reason || "It stopped connecting."} Until it is reconnected your booking pages may show no open times. Open Calendars > Hosts and use the reconnect link for ${name.get(c.host_id) || "the host"}.`,
          href: "/calendars",
        });
      }
    }
  } catch {
    /* best effort */
  }

  // Texting number: the carriers decided (approval takes 5 to 15 business days, so say so when it lands).
  try {
    const { data: sms } = await supabase.from("sms_accounts").select("status, status_note, approved_at, checked_at").eq("master_plan_id", masterPlanId).maybeSingle();
    if (sms?.status === "approved" && sms.approved_at && Date.now() - new Date(sms.approved_at as string).getTime() < 14 * 86400000) {
      out.push({ nkey: `sms-approved:${sms.approved_at}`, type: "action", title: "Your texting number is approved", body: "Open Settings > Text messages and press Send me a test, then try a booking with the text-reminder box ticked.", href: "/settings?tab=texts" });
    } else if (sms?.status === "rejected") {
      out.push({ nkey: `sms-rejected:${sms.checked_at}`, type: "action", title: "Your texting number needs a change", body: `${(sms.status_note as string) || "The carriers did not approve it yet."} Open Settings > Text messages to see what to change.`, href: "/settings?tab=texts" });
    }
  } catch {
    /* best effort */
  }

  // LinkedIn connection requests added from the inbox and not messaged yet.
  try {
    const { count } = await supabase
      .from("dm_cards")
      .select("id", { count: "exact", head: true })
      .eq("master_plan_id", masterPlanId)
      .eq("platform", "LI")
      .is("last_contacted_at", null)
      .ilike("notes", "Connection request received on LinkedIn%");
    if ((count ?? 0) > 0) {
      out.push({
        nkey: `li-requests:${count}`,
        type: "action",
        title: `${count} LinkedIn connection request${count === 1 ? "" : "s"} to accept`,
        body: "They are on your Outreach Pipeline. Accept each one on LinkedIn, then send your first message from the card.",
        href: "/dm-pipeline",
      });
    }
  } catch {
    /* best effort */
  }

  // Reminders the client typed in: due now, or coming up in the next 24 hours. Snoozing or re-timing one gives it a
  // new key, so it comes back to the bell.
  try {
    const { data: rem } = await supabase
      .from("reminders")
      .select("id, title, notes, remind_at, created_by")
      .eq("master_plan_id", masterPlanId)
      .eq("status", "open")
      .lte("remind_at", new Date(Date.now() + 24 * 3_600_000).toISOString())
      .order("remind_at")
      .limit(20);
    const theirs = new Set(await ownOnlyMemberLogins(masterPlanId)); // a team member's own reminders stay off the owner's bell
    for (const r of ((rem ?? []) as { id: string; title: string; notes: string | null; remind_at: string; created_by: string | null }[]).filter((x) => !(x.created_by && theirs.has(x.created_by)))) {
      const due = new Date(r.remind_at).getTime() <= Date.now();
      out.push({
        nkey: `reminder:${r.id}:${new Date(r.remind_at).getTime()}`,
        type: due ? "action" : "info",
        title: due ? `Reminder: ${r.title}` : `Coming up: ${r.title}`,
        body: r.notes ? r.notes.slice(0, 200) : due ? "This reminder is due. Mark it done or snooze it on the Reminders page." : `Set for ${new Date(r.remind_at).toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" })}.`,
        href: "/reminders",
      });
    }
  } catch {
    /* best effort */
  }

  // LC Volant recordings: a transcript that is ready to turn into a report, or one that failed (last 14 days).
  try {
    const { data: recs } = await supabase
      .from("volant_recordings")
      .select("id, file_name, status, error")
      .eq("master_plan_id", masterPlanId)
      .in("status", ["ready", "failed"])
      .is("used_at", null)
      .gte("created_at", new Date(Date.now() - 14 * 86_400_000).toISOString())
      .limit(10);
    for (const r of (recs ?? []) as { id: string; file_name: string; status: string; error: string | null }[]) {
      out.push(
        r.status === "ready"
          ? { nkey: `volant-ready:${r.id}`, type: "action", title: `Transcribed: ${r.file_name}`, body: "Name the voices and write the report in LC Volant.", href: "/volant" }
          : { nkey: `volant-failed:${r.id}`, type: "warning", title: `Couldn't transcribe: ${r.file_name}`, body: r.error || "Delete it in LC Volant and upload it again.", href: "/volant" },
      );
    }
  } catch {
    /* best effort */
  }

  // Client portals: a client wrote and the owner hasn't read it yet.
  try {
    const { data: unread } = await supabase.from("portal_messages").select("id, contact_id").eq("master_plan_id", masterPlanId).eq("author", "client").is("read_at", null).limit(20);
    const byContact = new Map<string, number>();
    for (const m of (unread ?? []) as { id: string; contact_id: string }[]) byContact.set(m.contact_id, (byContact.get(m.contact_id) ?? 0) + 1);
    if (byContact.size) {
      const { data: people } = await supabase.from("seq_contacts").select("id, first_name, last_name, email").in("id", Array.from(byContact.keys()));
      for (const p of (people ?? []) as { id: string; first_name: string | null; last_name: string | null; email: string }[]) {
        const n = byContact.get(p.id) ?? 0;
        out.push({ nkey: `portal-msg:${p.id}:${n}`, type: "action", title: `${[p.first_name, p.last_name].filter(Boolean).join(" ") || p.email} wrote in their portal`, body: `${n} new message${n === 1 ? "" : "s"}.`, href: `/client-portals?contact=${p.id}` });
      }
    }
  } catch {
    /* best effort */
  }

  // GST/HST (task 1520 follow-up): a registered account's return coming due, or a Canadian-dollar account nearing
  // the $30,000 registration line; and each provincial registration's return coming due. Each once per period (the
  // period is in the nkey).
  try {
    const [{ loadTaxSettings }, { gstAlerts, provAlerts }, { fourQuarterSales }] = await Promise.all([
      import("@/lib/salesTaxServer"),
      import("@/lib/finance/gstReport"),
      import("@/lib/salesTax"),
    ]);
    const today = new Date().toISOString().slice(0, 10);
    const t = await loadTaxSettings(masterPlanId, supabase);
    const home = await homeCurrency(masterPlanId, supabase);
    let sales = 0;
    if (!t.registered && home === "cad") {
      const since = `${Number(today.slice(0, 4)) - 1}-01-01`;
      const { data } = await supabase
        .from("finance_entries")
        .select("type, amount, currency, occurred_on")
        .eq("master_plan_id", masterPlanId)
        .eq("type", "income")
        .eq("currency", "cad")
        .gte("occurred_on", since)
        .limit(20000);
      sales = fourQuarterSales(((data || []) as { type: string; amount: number | string; currency: string; occurred_on: string }[]).map((r) => ({ ...r, amount: Number(r.amount) || 0 })), today);
    }
    out.push(...gstAlerts({ today, registered: t.registered, registeredFrom: t.registeredFrom, frequency: t.frequency, homeCurrency: home, fourQuarterSales: sales }));
    // QST / PST / RST returns coming due, one per registration and period (no registration-line alerts).
    out.push(...provAlerts({ today, provincial: t.provincial }));
  } catch {
    /* best effort */
  }

  void nowIso;
  return out;
}


// Alerts worth an email (the rest stay in the bell): keyed by nkey prefix.
export const EMAIL_WORTHY = ["score-drop:", "goals-slipped:", "deals-next-step:", "pipeline-quiet:", "rhythm:", "bill-due:", "review-due:", "legal-due:", "access-ends:", "gst-due:", "gst-line:", "pst-due:"];
export const isEmailWorthy = (nkey: string | null) => !!nkey && EMAIL_WORTHY.some((p) => nkey.startsWith(p));

// Brings the stored notifications in line with the live alerts (keeping
// read/dismissed state), and returns the ones still showing.
export async function syncNotifications(masterPlanId: string) {
  const supabase = createServerClient();
  const derived = await deriveNotifications(supabase, masterPlanId);
  const derivedKeys = new Set(derived.map((d) => d.nkey));

  const { data: existingRows } = await supabase
    .from("notifications")
    .select("id, nkey, read, dismissed")
    .eq("master_plan_id", masterPlanId);
  const existing = new Map(
    ((existingRows || []) as { id: string; nkey: string | null; read: boolean; dismissed: boolean }[])
      .filter((r) => r.nkey)
      .map((r) => [r.nkey as string, r])
  );

  for (const d of derived) {
    const prev = existing.get(d.nkey);
    if (prev) {
      await supabase
        .from("notifications")
        .update({ title: d.title, body: d.body, href: d.href, type: d.type, updated_at: new Date().toISOString() })
        .eq("id", prev.id);
    } else {
      await supabase.from("notifications").insert({ master_plan_id: masterPlanId, nkey: d.nkey, type: d.type, title: d.title, body: d.body, href: d.href });
    }
  }

  // Remove derived rows whose condition no longer holds (keep one-offs: nkey null).
  const staleIds = ((existingRows || []) as { id: string; nkey: string | null }[])
    .filter((r) => r.nkey && !derivedKeys.has(r.nkey))
    .map((r) => r.id);
  if (staleIds.length) await supabase.from("notifications").delete().in("id", staleIds);

  const { data: finalRows } = await supabase
    .from("notifications")
    .select("id, nkey, type, title, body, href, read, created_at, emailed_at")
    .eq("master_plan_id", masterPlanId)
    .eq("dismissed", false)
    .order("created_at", { ascending: false })
    .limit(30);
  return (finalRows || []) as {
    id: string;
    nkey: string | null;
    type: string;
    title: string;
    body: string;
    href: string;
    read: boolean;
    created_at: string;
    emailed_at: string | null;
  }[];
}
