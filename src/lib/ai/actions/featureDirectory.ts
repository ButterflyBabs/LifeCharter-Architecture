import type { ActionCtx, ActionTool, Db } from "./types";
import { housePlanId } from "@/lib/housePlan";
import { AI_SUPPORT, cleanFeature, newFeature, personalDetail, type Feature, type FeatureFields } from "@/lib/featureDirectory";

// Eloise's tools for the Feature Directory (Babs, 2026-12-24: only Babs or Eloise updates it, and never from an
// individual client's account). Offered only in Babs's own Telegram chat; every change waits for Babs's Approve.

const COLS = "id, name, area, location, what, ai, ai_note, updated_by, updated_at";
const LINKS = [{ label: "Open the Feature Directory", href: "/feature-directory" }];
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

const isHouse = async (ctx: ActionCtx) => (await housePlanId(ctx.db)) === ctx.planId;
const table = (ctx: ActionCtx) => ctx.db.from("feature_directory");
async function all(ctx: ActionCtx): Promise<Feature[]> {
  const { data, error } = await table(ctx).select(COLS).eq("master_plan_id", ctx.planId).order("name").limit(1000);
  if (error) throw new Error("The Feature Directory could not be read.");
  return (data ?? []) as Feature[];
}
async function find(ctx: ActionCtx, name: string): Promise<Feature | { error: string }> {
  const rows = await all(ctx);
  const n = name.toLowerCase();
  const exact = rows.find((r) => r.name.toLowerCase() === n);
  if (exact) return exact;
  const some = n ? rows.filter((r) => r.name.toLowerCase().includes(n)) : [];
  if (some.length === 1) return some[0];
  return { error: some.length ? `several entries match: ${some.slice(0, 8).map((r) => `"${r.name}"`).join(", ")}. Use the full name.` : "there is no entry by that name. Search with read_feature_directory first." };
}
async function clientNames(db: Db, housePlan: string): Promise<string[]> {
  const [{ data, error }, { data: house }] = await Promise.all([
    db.from("client_master_plans").select("id, user_id, client_name").limit(1000),
    db.from("client_master_plans").select("user_id").eq("id", housePlan).maybeSingle(),
  ]);
  const { data: people, error: e2 } = await db.from("profiles").select("id, full_name").limit(1000);
  if (error || e2) throw new Error("I could not check it for client names, so I did not prepare it."); // never skip the check
  const names = [
    ...((data ?? []) as { id: string; client_name: string | null }[]).filter((p) => p.id !== housePlan).map((p) => p.client_name),
    ...((people ?? []) as { id: string; full_name: string | null }[]).filter((p) => p.id !== house?.user_id).map((p) => p.full_name),
  ];
  // The demo business and the practice contact are ours, not clients.
  return names.filter((x): x is string => !!x && !/^(demo\b|eloise\b)/i.test(x));
}

type Planned = { action: "add"; fields: FeatureFields } | { action: "update"; row: Feature; fields: Partial<FeatureFields> } | { action: "remove"; row: Feature };
async function resolve(args: Record<string, unknown>, ctx: ActionCtx): Promise<Planned | { error: string }> {
  if (!(await isHouse(ctx))) return { error: "the Feature Directory is only in Babs's own account." };
  const action = str(args.action);
  const fields = cleanFeature({ ...args, name: action === "add" ? args.name : args.new_name });
  const problem = action === "remove" ? null : personalDetail(Object.values(fields).join("\n"), await clientNames(ctx.db, ctx.planId));
  if (problem) return { error: `${problem}. The Feature Directory never carries anything from an individual client's account. Rewrite it without that.` };

  if (action === "add") {
    const f = newFeature(fields);
    if ("error" in f) return { error: f.error };
    if ((await all(ctx)).some((r) => r.name.toLowerCase() === f.name.toLowerCase())) return { error: `"${f.name}" is already there. Use action update.` };
    return { action, fields: f };
  }
  const row = await find(ctx, str(args.name));
  if ("error" in row) return row;
  if (action === "remove") return { action, row };
  if (action !== "update") return { error: "action must be add, update or remove." };
  if (fields.name === "") delete fields.name;
  if (fields.area === "") delete fields.area;
  const changed = Object.fromEntries(Object.entries(fields).filter(([k, v]) => v !== row[k as keyof FeatureFields])) as Partial<FeatureFields>;
  if (!Object.keys(changed).length) return { error: "that is what it says already." };
  if (changed.name && (await all(ctx)).some((r) => r.id !== row.id && r.name.toLowerCase() === changed.name!.toLowerCase())) return { error: `"${changed.name}" is already there.` };
  return { action, row, fields: changed };
}

const LABEL: Record<keyof FeatureFields, string> = { name: "Name", area: "Area", location: "Where", what: "What it does", ai: "AI support", ai_note: "AI note" };
const show = (k: keyof FeatureFields, v: string) => (k === "ai" ? AI_SUPPORT[v as keyof typeof AI_SUPPORT] : v || "(empty)");

export const readFeatureDirectory: ActionTool = {
  name: "read_feature_directory",
  kind: "read",
  apiPath: "/api/feature-directory",
  description: "Search Babs's LCCS Feature Directory: every Command Suite feature, where it is, what it does and its AI support. Leave search empty for a list of the areas with counts. Use the exact name it gives when changing an entry.",
  parameters: { type: "object", properties: { search: { type: "string", description: "Words from the name, place or description." }, area: { type: "string" } } },
  read: async (args, ctx) => {
    if (!(await isHouse(ctx))) return "The Feature Directory is only in Babs's own account.";
    const rows = await all(ctx);
    const words = str(args.search).toLowerCase().split(/\s+/).filter(Boolean);
    const area = str(args.area).toLowerCase();
    if (!words.length && !area) {
      const count = new Map<string, number>();
      rows.forEach((r) => count.set(r.area, (count.get(r.area) ?? 0) + 1));
      return `${rows.length} features. Areas: ${Array.from(count).map(([a, n]) => `${a} (${n})`).join(", ")}.`;
    }
    const hits = rows.filter((r) => (!area || r.area.toLowerCase() === area) && words.every((w) => `${r.name} ${r.location} ${r.what} ${r.ai_note}`.toLowerCase().includes(w)));
    const named = (r: Feature) => words.filter((w) => r.name.toLowerCase().includes(w)).length;
    hits.sort((a, b) => named(b) - named(a));
    const n = hits.length <= 3 ? 6000 : 500;
    return hits.length ? `${hits.length} match${hits.length > 12 ? "; the first 12" : ""}:\n${hits.slice(0, 12).map((r) => JSON.stringify({ name: r.name, area: r.area, where: r.location.slice(0, 300), what: r.what.slice(0, n), ai: r.ai, ai_note: r.ai_note.slice(0, n) })).join("\n")}` : "Nothing matches.";
  },
};

export const changeFeatureDirectory: ActionTool = {
  name: "change_feature_directory",
  kind: "write",
  ownerOnly: true,
  apiPath: "/api/feature-directory",
  description:
    "Add, update or remove ONE entry in Babs's LCCS Feature Directory; she approves first. Only when Babs asks. It describes the product and Babs's own account: NEVER base an entry on an individual client's account, and never include a client's, contact's or team member's name, email or details. For update, give only what changes; what you send replaces that field, so read the entry first and keep the rest of its wording.",
  parameters: {
    type: "object",
    properties: {
      action: { type: "string", enum: ["add", "update", "remove"] },
      name: { type: "string", description: "The feature's name (for update or remove, the name it has now)." },
      new_name: { type: "string", description: "Update only: a new name." },
      area: { type: "string", description: "Its area in the left menu, such as Daily Operations. Use an existing area." },
      location: { type: "string", description: "Where to find it, with the page address." },
      what: { type: "string", description: "What it does, in plain words." },
      ai: { type: "string", enum: Object.keys(AI_SUPPORT), description: "Yes = AI-powered, Partial = has an AI button, No = no AI." },
      ai_note: { type: "string", description: "Optional: how AI is part of it." },
    },
    required: ["action", "name"],
  },
  plan: async (args, ctx) => {
    const p = await resolve(args, ctx);
    if ("error" in p) return p;
    if (p.action === "remove") return { preview: { title: `Remove "${p.row.name}" from the Feature Directory`, lines: [`Area: ${p.row.area}`, p.row.what], links: LINKS } };
    const lines = (Object.keys(LABEL) as (keyof FeatureFields)[])
      .filter((k) => p.fields[k] !== undefined && (p.action === "update" || (k !== "name" && p.fields[k])))
      .map((k) => (p.action === "update" ? `${LABEL[k]}, now: ${show(k, p.row[k])}\n${LABEL[k]}, new: ${show(k, p.fields[k]!)}` : `${LABEL[k]}: ${show(k, p.fields[k]!)}`));
    return { preview: { title: p.action === "add" ? `Add "${p.fields.name}" to the Feature Directory` : `Update "${p.row.name}" in the Feature Directory`, lines, links: LINKS } };
  },
  run: async (args, ctx) => {
    const p = await resolve(args, ctx);
    if ("error" in p) throw new Error(`It can't be done now: ${p.error}`);
    const stamp = { updated_by: "Eloise", updated_at: new Date().toISOString() };
    if (p.action === "add") {
      const { data, error } = await table(ctx).insert({ ...p.fields, ...stamp, master_plan_id: ctx.planId }).select("id").single();
      if (error || !data) throw new Error("It didn't save.");
      return { summary: `Added "${p.fields.name}" to the Feature Directory.`, result: { links: LINKS }, undo: { remove: data.id } };
    }
    const { error } = p.action === "update"
      ? await table(ctx).update({ ...p.fields, ...stamp }).eq("id", p.row.id).eq("master_plan_id", ctx.planId)
      : await table(ctx).delete().eq("id", p.row.id).eq("master_plan_id", ctx.planId);
    if (error) throw new Error("It didn't save.");
    return { summary: `${p.action === "update" ? "Updated" : "Removed"} "${p.row.name}" in the Feature Directory.`, result: { links: LINKS }, undo: { restore: p.row } };
  },
  undo: async (u, ctx) => {
    if (!(await isHouse(ctx))) throw new Error("Not available.");
    const { error } = u.remove
      ? await table(ctx).delete().eq("id", u.remove as string).eq("master_plan_id", ctx.planId)
      : await table(ctx).upsert({ ...(u.restore as Feature), master_plan_id: ctx.planId });
    if (error) throw new Error("It didn't undo.");
    return "The Feature Directory is back as it was.";
  },
};
