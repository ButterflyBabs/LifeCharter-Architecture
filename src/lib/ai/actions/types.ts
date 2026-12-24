import type { createServerClient } from "@/lib/supabase/server";

// The Suite's AI assistant can DO things for a client, not just answer. Each thing it can do is a tool.
// A "write" tool never runs when the assistant asks for it: the client sees a preview and presses Approve.
// A "read" tool only looks things up and runs straight away.
export type Db = ReturnType<typeof createServerClient>;

export interface ActionCtx {
  planId: string; // the ONE account this request belongs to; every query must filter by it
  userEmail: string | null;
  db: Db;
}

export interface PreviewLink {
  label: string;
  href: string; // an internal path such as /sequences-manager?seq=<id>
}
export interface Preview {
  title: string;
  lines: string[];
  /** Where the client can open exactly what the card is about (to read it, or to see it after approving). */
  links?: PreviewLink[];
}

export type PlanResult = { preview: Preview } | { error: string };
export type RunResult = { summary: string; result?: Record<string, unknown>; undo?: Record<string, unknown> };

export interface ActionTool {
  name: string;
  description: string;
  parameters: Record<string, unknown>; // JSON schema
  kind: "read" | "write";
  /** A write that is only a harmless note (it can be undone): it runs when called, with no Approve step. */
  auto?: boolean;
  /** Only the Alignment Architect herself may approve, cancel or undo it, never a team member. */
  ownerOnly?: boolean;
  // A representative API path, so an invited team member's role and feature limits are applied.
  apiPath: string;
  read?: (args: Record<string, unknown>, ctx: ActionCtx) => Promise<string>;
  plan?: (args: Record<string, unknown>, ctx: ActionCtx) => Promise<PlanResult>;
  run?: (args: Record<string, unknown>, ctx: ActionCtx) => Promise<RunResult>;
  undo?: (undo: Record<string, unknown>, ctx: ActionCtx) => Promise<string>;
}
