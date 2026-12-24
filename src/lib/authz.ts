import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createServerClient as createServiceClient } from "@/lib/supabase/server";
import { switcherAllowed } from "@/lib/accountSwitcher";
import { VIEW_MEMBER_COOKIE, isMemberId } from "@/lib/viewMember";
import { memberAccessExpired } from "@/lib/teamRoles";
import { actingUser } from "@/lib/actingUser";

// Super-admin gate for privileged actions (e.g. coach overrides).
//
// While AUTH_ENABLED is off, the app is single-user (the owner), who IS the
// super admin — so this returns true. Once auth is on, only signed-in users
// whose email is in SUPER_ADMIN_EMAILS (falling back to ALLOWED_EMAIL) qualify;
// everyone else — including signed-in clients — is denied.

export function authEnabled(): boolean {
  return process.env.AUTH_ENABLED === "true";
}

export function superAdminEmails(): string[] {
  return (process.env.SUPER_ADMIN_EMAILS || process.env.ALLOWED_EMAIL || "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

// The signed-in user (id + email) from the request cookies, or null. Null when
// auth is off, misconfigured, or nobody is signed in.
export async function sessionUser(): Promise<{ id: string; email: string | null } | null> {
  const acting = actingUser(); // the owner's own Telegram chat, already verified (lib/actingUser.ts)
  if (acting) return acting;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const cookieStore = cookies();
    const supabase = createServerClient(url, key, {
      cookies: {
        get: (name: string) => cookieStore.get(name)?.value,
        set() {},
        remove() {},
      },
    });
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;
    return { id: user.id, email: user.email ?? null };
  } catch {
    return null;
  }
}

export function isOwnerEmail(email: string | null | undefined): boolean {
  const admins = superAdminEmails();
  if (admins.length === 0) return true; // no list configured → treat as owner (dev convenience)
  return Boolean(email && admins.includes(email.toLowerCase()));
}

// ── Account switcher ─────────────────────────────────────────────────────────
// One login can be BOTH the owner of its own account AND an invited team member of someone
// else's (Marcello: his own account + AmiLynne's Sales role). Their last choice is kept in the
// lc_acct cookie ("team" = work inside the team account; anything else = their own account).
// The cookie is only a preference: every use below re-checks that the membership really exists.
export const ACCOUNT_COOKIE = "lc_acct";

export function prefersTeamAccount(): boolean {
  try {
    return cookies().get(ACCOUNT_COOKIE)?.value === "team";
  } catch {
    return false; // outside a request scope
  }
}

// Does this login own an account of its own (a client plan or a workspace)?
export async function hasOwnAccount(userId: string): Promise<boolean> {
  try {
    const supabase = createServiceClient();
    const [plan, space] = await Promise.all([
      supabase.from("client_master_plans").select("id").eq("user_id", userId).limit(1),
      supabase.from("workspaces").select("id").eq("owner_id", userId).limit(1),
    ]);
    return Boolean(plan.data?.length || space.data?.length);
  } catch {
    return false;
  }
}

export async function isSuperAdmin(): Promise<boolean> {
  if (!authEnabled()) return true; // single-user owner context
  const user = await sessionUser();
  if (!user?.email) return false;
  return isOwnerEmail(user.email);
}

// The Alignment Architect: Babs alone. Hard-wired to her email (not the SUPER_ADMIN_EMAILS list),
// so her private pages (Website Reviews, Command Shift participants, MasterClass results) can
// never be opened by anyone else, even someone later added as an admin.
export const ALIGNMENT_ARCHITECT_EMAIL = "amilynne@amilynnecarroll.com";

export async function isAlignmentArchitect(): Promise<boolean> {
  const user = await sessionUser();
  return (user?.email || "").toLowerCase() === ALIGNMENT_ARCHITECT_EMAIL;
}

// Who is making this request, and what may they do?
//   - owner  : the account owner (or single-user mode) — full access
//   - member : an invited team member — scoped to the owner's data, limited by
//              their per-area permissions
//   - none   : signed out, or a signed-in user who is neither owner nor member
//
// This is the seam permission enforcement (Stage 3C) reads. Data scoping still
// flows through resolveMasterPlanId, which mirrors the member lookup below.
export type ActorKind = "owner" | "member" | "none";
export interface Actor {
  kind: ActorKind;
  userId: string | null;
  email: string | null;
  memberId: string | null;
  workspaceId: string | null;
  role: string | null; // team role for kind "member" (admin | editor | viewer | sales)
  permissions: Record<string, string>;
}

/** The team member the owner has open with "View as team member", or null. Only the owner can have one. */
export async function viewedMember(): Promise<{ id: string; name: string; email: string; role: string; workspaceId: string | null; permissions: Record<string, unknown> } | null> {
  const id = cookies().get(VIEW_MEMBER_COOKIE)?.value;
  if (!isMemberId(id)) return null;
  const user = await sessionUser();
  if (!isOwnerEmail(user?.email)) return null;
  try {
    const { data } = await createServiceClient().from("workspace_members").select("id, name, email, role, workspace_id, permissions").eq("id", id).maybeSingle();
    if (!data) return null;
    return { id: data.id as string, name: (data.name as string) || (data.email as string), email: String(data.email || "").toLowerCase(), role: (data.role as string) || "viewer", workspaceId: (data.workspace_id as string) ?? null, permissions: (data.permissions as Record<string, unknown>) || {} };
  } catch {
    return null;
  }
}

export async function resolveActor(): Promise<Actor> {
  const none: Actor = {
    kind: "none",
    userId: null,
    email: null,
    memberId: null,
    workspaceId: null,
    role: null,
    permissions: {},
  };

  // Single-user mode: the one user is the owner.
  if (!authEnabled()) {
    return { ...none, kind: "owner" };
  }

  const user = await sessionUser();
  if (!user) return none;

  if (isOwnerEmail(user.email)) {
    // While the owner has "View as team member" open, she is that member for everything the app asks of an actor.
    const vm = actingUser() ? null : await viewedMember();
    if (vm) return { kind: "member", userId: user.id, email: vm.email, memberId: vm.id, workspaceId: vm.workspaceId, role: vm.role, permissions: vm.permissions as Record<string, string> };
    return { ...none, kind: "owner", userId: user.id, email: user.email };
  }

  const email = (user.email || "").toLowerCase();
  if (!email) return none;

  // Someone with their own account who has not switched into the team account is working as the
  // owner of their own account, exactly like any other client: the team role does not apply.
  if (!(prefersTeamAccount() && switcherAllowed(email)) && (await hasOwnAccount(user.id))) return none;

  try {
    const supabase = createServiceClient();
    const { data: m } = await supabase
      .from("workspace_members")
      .select("id, workspace_id, role, permissions, status")
      .ilike("email", email)
      .in("status", ["active", "pending"])
      .maybeSingle();
    if (m?.id && !memberAccessExpired(m.permissions)) {
      // First time we see them signed in: bind the login identity + activate.
      await supabase
        .from("workspace_members")
        .update({ user_id: user.id, status: "active" })
        .eq("id", m.id);
      return {
        kind: "member",
        userId: user.id,
        email: user.email,
        memberId: m.id as string,
        workspaceId: (m.workspace_id as string) ?? null,
        role: (m.role as string) ?? null,
        permissions: (m.permissions as Record<string, string>) || {},
      };
    }
  } catch (e) {
    console.error("resolveActor member lookup:", e);
  }

  return none;
}

// May this request change account-level settings (currency, GST/HST, payments, bank feeds)? Owners and team
// admins, and a client signed in to their own account: resolveActor reports that client as "none" (they are not
// a team member), so "none" alone must not be read as signed out. Signed-out requests stay refused.
export async function canManageAccount(actor?: Actor): Promise<boolean> {
  const a = actor ?? (await resolveActor());
  if (a.kind === "owner") return true;
  if (a.kind === "member") return a.role === "admin";
  return !!(await sessionUser().catch(() => null));
}

// Support Desk (and any other house-only page a team member may be given): Babs has full access; a member of
// Babs's OWN team workspace (never a client's) gets the level she set for that feature; everyone else gets none.
export async function houseFeatureLevel(feature: string): Promise<"none" | "view" | "edit"> {
  if (await isAlignmentArchitect()) return "edit";
  const actor = await resolveActor();
  if (actor.kind !== "member" || !actor.workspaceId || actor.role === "sales" || actor.role === "consultant") return "none";
  const feats = (actor.permissions as { features?: Record<string, string> }).features;
  const level = feats?.[feature];
  if (level !== "view" && level !== "edit") return "none";
  try {
    const db = createServiceClient();
    const { data: ws } = await db.from("workspaces").select("master_plan_id").eq("id", actor.workspaceId).maybeSingle();
    if (!ws?.master_plan_id) return "none";
    const { data: plan } = await db.from("client_master_plans").select("client_email").eq("id", ws.master_plan_id).maybeSingle();
    const owner = ((plan?.client_email as string | undefined) || "").toLowerCase();
    if (!owner || !superAdminEmails().includes(owner)) return "none";
  } catch {
    return "none";
  }
  return actor.role === "viewer" ? "view" : level;
}

// The Demo Account (sample data for live demos): Babs, plus a member of her own team workspace she has allowed to
// present it (permissions.extras.demo). Never a client, never a member of someone else's workspace.
export async function canPresentDemo(): Promise<boolean> {
  if (await isAlignmentArchitect()) return true;
  const actor = await resolveActor();
  if (actor.kind !== "member" || !actor.workspaceId) return false;
  if ((actor.permissions as { extras?: { demo?: unknown } } | null)?.extras?.demo !== true) return false;
  try {
    const db = createServiceClient();
    const { data: ws } = await db.from("workspaces").select("master_plan_id").eq("id", actor.workspaceId).maybeSingle();
    if (!ws?.master_plan_id) return false;
    const { data: plan } = await db.from("client_master_plans").select("client_email").eq("id", ws.master_plan_id).maybeSingle();
    return superAdminEmails().includes(((plan?.client_email as string | undefined) || "").toLowerCase());
  } catch {
    return false;
  }
}
