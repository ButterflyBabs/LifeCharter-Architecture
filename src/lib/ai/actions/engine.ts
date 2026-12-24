import { createServerClient } from "@/lib/supabase/server";
import { authEnabled, resolveActor, sessionUser } from "@/lib/authz";
import { memberApiAccess, featureApiAccess, cleanFeatureMap } from "@/lib/teamRoles";
import { toolByName } from "./registry";
import type { ActionCtx, ActionTool, Preview, PreviewLink } from "./types";

export interface ActionCard {
  id: string;
  tool: string;
  status: "proposed" | "executed" | "cancelled" | "failed" | "undone";
  title: string;
  lines: string[];
  summary?: string;
  error?: string;
  canUndo?: boolean;
  links?: PreviewLink[]; // where to open what this card is about
  result?: Record<string, unknown>; // for a note that saved itself: what it produced
  args?: Record<string, unknown>; // only while waiting for approval, so the client can ask for changes
}

// Where each kind of card lands, so EVERY approval card says where to look (a tool can give its own, more exact links).
const TOOL_LINKS: Record<string, PreviewLink> = {
  // Only the cards where there is something to READ before approving get a link; simple changes stay as they are.
  draft_broadcast: { label: "Open Campaigns & Broadcasts", href: "/sequences-manager?tab=broadcasts" },
  draft_email_sequence: { label: "Open Campaigns & Broadcasts", href: "/sequences-manager" },
  enroll_in_campaign: { label: "Open Campaigns & Broadcasts", href: "/sequences-manager" },
  create_content_posts: { label: "Open the Content Calendar", href: "/daily-compass/calendar" },
  create_form: { label: "Open Forms", href: "/contacts?tab=forms" },
  update_form: { label: "Open Forms", href: "/contacts?tab=forms" },
  create_booking_link: { label: "Open Links & Forms", href: "/links-directory" },
  update_booking_link: { label: "Open Links & Forms", href: "/links-directory" },
  send_invoice: { label: "Open Payments & Invoices", href: "/payments" },
  create_payment_link: { label: "Open Offers & Packages", href: "/sales/offers" },
  create_sop: { label: "Open Playbook & SOPs", href: "/operations/sops" },
  update_sop: { label: "Open Playbook & SOPs", href: "/operations/sops" },
  edit_sop_steps: { label: "Open Playbook & SOPs", href: "/operations/sops" },
  add_sop_from_template: { label: "Open Playbook & SOPs", href: "/operations/sops" },
  create_offer: { label: "Open Offers & Packages", href: "/sales/offers" },
  update_offer: { label: "Open Offers & Packages", href: "/sales/offers" },
};
const linksFor = (tool: string, preview: Preview): PreviewLink[] => {
  const own = (preview.links ?? []).filter((l) => l.href.startsWith("/") && !l.href.startsWith("//")).slice(0, 3);
  if (own.length) return own;
  const d = TOOL_LINKS[tool];
  if (tool === "update_plan_section" || tool === "fill_plan_answers") return [{ label: "Open the plan to read it", href: "/business-plan" }];
  return d ? [d] : [];
};

const MAX_ARGS_BYTES = 20000;

/** Runs a look-up that is offered in one place only, so it is not in ACTION_TOOLS (lib/ai/actions/accountData.ts). */
export async function runRead(tool: ActionTool, rawArgs: string, ctx: ActionCtx): Promise<string> {
  try {
    return await tool.read!(rawArgs ? JSON.parse(rawArgs) : {}, ctx);
  } catch (e) {
    console.error("assistant tool", tool.name, e);
    return "I couldn't look that up.";
  }
}

// The assistant asked for a tool. Reads run now; writes are only PLANNED: a preview is saved and shown
// to the client, and nothing changes until they press Approve. Returns the text handed back to the model.
export async function handleToolCall(
  name: string,
  rawArgs: string,
  ctx: ActionCtx,
  cards: ActionCard[]
): Promise<string> {
  const tool = toolByName(name);
  if (!tool) return "That is not something I can do.";
  if (rawArgs.length > MAX_ARGS_BYTES) return "That request was too large.";
  let args: Record<string, unknown> = {};
  try {
    args = rawArgs ? JSON.parse(rawArgs) : {};
  } catch {
    return "I couldn't read that request. Ask for it again in different words.";
  }
  try {
    if (tool.kind === "read") return await tool.read!(args, ctx);
    const planned = await tool.plan!(args, ctx);
    if ("error" in planned) return `Cannot do that yet: ${planned.error}`;
    // A harmless note (a saved report) saves itself and can be undone, so there is no Approve step to confuse anyone.
    if (tool.auto && tool.run) {
      const now = new Date().toISOString();
      const { data: row } = await ctx.db
        .from("assistant_actions")
        .insert({ master_plan_id: ctx.planId, requested_by: ctx.userEmail, tool: tool.name, args, preview: planned.preview, status: "executed", decided_at: now })
        .select("id")
        .single();
      const out = await tool.run(args, ctx);
      const result = { ...(out.result ?? {}), summary: out.summary };
      if (row?.id) await ctx.db.from("assistant_actions").update({ result, undo: out.undo ?? null }).eq("id", row.id as string);
      cards.push({
        id: (row?.id as string) ?? `auto-${Date.now()}`,
        tool: tool.name,
        status: "executed",
        title: planned.preview.title,
        lines: [],
        summary: out.summary,
        links: (out.result?.links as PreviewLink[] | undefined) ?? [],
        result: out.result,
        canUndo: !!out.undo && !!tool.undo,
      });
      return `Saved: ${out.summary} It saved itself, so there is NOTHING to approve for the report. The client's checklist is on the Waiting for your approval page.`;
    }
    const { data, error } = await ctx.db
      .from("assistant_actions")
      .insert({ master_plan_id: ctx.planId, requested_by: ctx.userEmail, tool: tool.name, args, preview: { ...planned.preview, links: linksFor(tool.name, planned.preview) }, status: "proposed" })
      .select("id")
      .single();
    if (error || !data) return "I couldn't prepare that just now.";
    cards.push({ id: data.id as string, tool: tool.name, status: "proposed", title: planned.preview.title, lines: planned.preview.lines, links: linksFor(tool.name, planned.preview), args });
    return `Prepared for the client's approval: "${planned.preview.title}". NOTHING has changed yet. Tell them to review it and press Approve.`;
  } catch (e) {
    console.error("assistant tool", name, e);
    return "Something went wrong preparing that.";
  }
}

export const toCard = (r: Record<string, unknown>): ActionCard => {
  const p = (r.preview ?? {}) as Preview;
  const res = (r.result ?? {}) as { summary?: string; links?: PreviewLink[] };
  return {
    id: r.id as string,
    tool: r.tool as string,
    status: r.status as ActionCard["status"],
    title: p.title ?? "",
    lines: p.lines ?? [],
    links: r.status === "executed" && res.links?.length ? res.links : (p.links && p.links.length ? p.links : (TOOL_LINKS[r.tool as string] ? [TOOL_LINKS[r.tool as string]] : [])),
    summary: res.summary,
    error: (r.error as string) ?? undefined,
    canUndo: r.status === "executed" && !!r.undo && !!toolByName(r.tool as string)?.undo,
    ...(r.status === "proposed" ? { args: (r.args ?? {}) as Record<string, unknown> } : {}),
  };
};

export async function listRecentActions(planId: string): Promise<ActionCard[]> {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { data } = await createServerClient()
    .from("assistant_actions")
    .select("id, tool, status, preview, result, undo, error")
    .eq("master_plan_id", planId)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(20);
  return ((data ?? []) as Record<string, unknown>[]).map(toCard);
}

// Approve, cancel or undo one prepared action. The account, and any team-member limits, are checked here.
export async function decideAction(
  id: string,
  decision: "approve" | "cancel" | "undo",
  planId: string
): Promise<{ ok: true; card: ActionCard } | { ok: false; error: string; status: number }> {
  const db = createServerClient();
  const { data: row } = await db.from("assistant_actions").select("*").eq("id", id).eq("master_plan_id", planId).maybeSingle();
  if (!row) return { ok: false, error: "I can't find that action.", status: 404 };
  const tool = toolByName(row.tool as string);
  if (!tool) return { ok: false, error: "That action is no longer available.", status: 400 };

  // Account owners and clients are signed in people with their own account; invited team members
  // are limited by their role and feature access.
  const actor = await resolveActor();
  const user = await sessionUser();
  if (authEnabled() && !user) return { ok: false, error: "Please sign in.", status: 401 };
  if (actor.kind === "member") {
    const features = cleanFeatureMap((actor.permissions as { features?: unknown } | null)?.features);
    const v = memberApiAccess(actor.role, tool.apiPath, "POST", features);
    if (!v.allow) return { ok: false, error: v.reason, status: 403 };
    const f = featureApiAccess(features, tool.apiPath, "POST");
    if (!f.allow) return { ok: false, error: f.reason, status: 403 };
  }
  const ctx: ActionCtx = { planId, userEmail: user?.email ?? actor.email, db };
  const now = new Date().toISOString();

  if (decision === "cancel") {
    if (row.status !== "proposed") return { ok: false, error: "That one has already been handled.", status: 409 };
    await db.from("assistant_actions").update({ status: "cancelled", decided_at: now }).eq("id", id);
    return { ok: true, card: toCard({ ...row, status: "cancelled" }) };
  }

  if (decision === "approve") {
    if (row.status !== "proposed") return { ok: false, error: "That one has already been handled.", status: 409 };
    // Claim it first so a double-click can never run it twice.
    const { data: claimed } = await db.from("assistant_actions").update({ status: "executed", decided_at: now }).eq("id", id).eq("status", "proposed").select("id").maybeSingle();
    if (!claimed) return { ok: false, error: "That one has already been handled.", status: 409 };
    try {
      const out = await tool.run!((row.args ?? {}) as Record<string, unknown>, ctx);
      const result = { ...(out.result ?? {}), summary: out.summary };
      await db.from("assistant_actions").update({ result, undo: out.undo ?? null }).eq("id", id);
      // So the assistant remembers it in the conversation.
      await db.from("assistant_messages").insert({ master_plan_id: planId, source: "action", role: "assistant", content: `Done: ${out.summary}`, created_at: new Date().toISOString() });
      return { ok: true, card: toCard({ ...row, status: "executed", result, undo: out.undo ?? null }) };
    } catch (e) {
      const msg = e instanceof Error ? e.message : "It didn't work.";
      await db.from("assistant_actions").update({ status: "failed", error: msg }).eq("id", id);
      return { ok: true, card: toCard({ ...row, status: "failed", error: msg }) };
    }
  }

  // undo
  if (row.status !== "executed" || !row.undo || !tool.undo) return { ok: false, error: "That can't be undone.", status: 409 };
  try {
    const summary = await tool.undo(row.undo as Record<string, unknown>, ctx);
    await db.from("assistant_actions").update({ status: "undone", decided_at: now }).eq("id", id);
    return { ok: true, card: { ...toCard({ ...row, status: "undone" }), summary } };
  } catch {
    return { ok: false, error: "I couldn't undo that.", status: 500 };
  }
}
