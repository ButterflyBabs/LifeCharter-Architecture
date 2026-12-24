import type { NextResponse } from "next/server";
import OpenAI from "openai";
import { aiClient } from "@/lib/ai/client";
import { screenMessage, CRISIS_REPLY } from "@/lib/ai/redFlags";
import { resolveAiConfig } from "@/lib/ai/config";
import { resolveMasterPlanId, isDemoRequest } from "@/lib/scoring/masterPlan";
import { resolveUserTimeZone } from "@/lib/userTimezone";
import { currentMailOwner } from "@/lib/mailOwner";
import { buildAssistantKnowledge, loadHistory, saveTurn, assistantSystemPrompt } from "@/lib/ai/assistantContext";
import { memberAiGate } from "@/lib/ai/memberCap";
import { createServerClient } from "@/lib/supabase/server";
import { openAiToolDefs } from "@/lib/ai/actions/registry";
import { approvedHelpFor } from "@/lib/ai/helpSuggestions";
import { handleToolCall, type ActionCard } from "@/lib/ai/actions/engine";
import { sessionUser } from "@/lib/authz";
import { claimsDone, NOT_YET_SENT } from "@/lib/ai/approvalClaim";

// One question to the assistant, and its answer. The in-app chat (/api/mariposa) and the owner's Telegram bot
// (lib/telegramServer.ts) both go through here, so they can never drift apart.

/** Set when the question comes from somewhere other than the in-app chat. */
export interface AssistantChannel {
  source: string; // saved with each message; only this channel's own turns are read back as history
  name?: string; // what the assistant is called there
  prompt: string; // how to reply there, and what stays out
  blocks: (tool: string) => boolean; // tools that are never offered or run there
}

export interface AssistantAnswer {
  reply?: string;
  actions?: ActionCard[];
  needsKey?: boolean;
  response?: NextResponse; // a ready-made refusal (a team member over their monthly cap)
}

// The assistant persona — {name} is the account's configured assistant name.
function persona(name: string): string {
  return `You are ${name}, the executive-assistant AI in the LifeCharter Command Suite, focused on daily execution and momentum.

You help the founder run their day across their ventures.

Be warm, grounded, and concise. Prioritize one clear next action over long lists. Keep replies under 130 words unless asked for more.`;
}

// Ask the assistant. It answers from THIS client's own assessments, live scores
// and today's tasks, and remembers the conversation so far.
// A request to write or revise a plan section: the answer must come back as an Approve card, not as text in the chat.
const PLAN_WRITE_ASK = /\b(write|draft|fill|revise|rewrite|update|complete|add to)\b[^.?!]{0,60}\b(section|plan)\b/i;

// On a plan page, tell the assistant which plan they mean so "my Ideal Client section" lands in the right one.
function pageKind(page: string): string {
  return /marketing plan/i.test(page) ? "marketing" : /sales plan/i.test(page) ? "sales" : /business plan/i.test(page) ? "business" : /forecast/i.test(page) ? "forecasting" : "";
}
// If they are on a plan page and did not name a different plan, the plan on the page is the one they mean.
function pinPlan(name: string, rawArgs: string, page: string, message: string): string {
  if (name !== "update_plan_section" && name !== "read_plan" && name !== "fill_plan_answers") return rawArgs;
  const kind = pageKind(page);
  if (!kind || /\b(business|marketing|sales|forecast\w*)\b/i.test(message)) {
    if (name !== "fill_plan_answers" || !/\b(each|every|all|whole|entire)\b/i.test(message)) return rawArgs;
    try {
      const a = JSON.parse(rawArgs);
      delete a.section;
      return JSON.stringify(a);
    } catch {
      return rawArgs;
    }
  }
  try {
    const a = { ...JSON.parse(rawArgs), plan_type: kind };
    // "each section" / "my whole plan" is ONE approval for the plan, not one card per section.
    if (name === "fill_plan_answers" && /\b(each|every|all|whole|entire)\b/i.test(message)) delete a.section;
    return JSON.stringify(a);
  } catch {
    return rawArgs;
  }
}

function planHint(page: string): string {
  const kind = pageKind(page);
  return kind ? ` If they ask you to write or change a plan section here, they mean their ${kind} plan: use plan_type "${kind}" unless they name a different plan.` : "";
}

export async function askAssistant(input: { message: string; shown: string; page?: string; tz?: string | null; channel?: AssistantChannel }): Promise<AssistantAnswer> {
  const { message, shown, channel } = input;
  const page = input.page ?? "";
  const { name: accountName, key, instructions, notes } = await resolveAiConfig();
  const name = channel?.name || accountName;
  const source = channel?.source ?? "mariposa";
  // Red flags first (see lib/ai/redFlags.ts): a client in distress gets the fixed caring reply with crisis
  // resources whatever the AI key or monthly cap says, and a person on the team is told. Not in the public demo.
  const flagPlan = isDemoRequest() ? null : await resolveMasterPlanId();
  const flag = await screenMessage(flagPlan, message, { demo: isDemoRequest() });
  if (flag.crisis) {
    if (flagPlan) await saveTurn(flagPlan, source, shown, CRISIS_REPLY).catch((e) => console.error("saveTurn:", e));
    return { reply: CRISIS_REPLY };
  }
  const overCap = await memberAiGate(key);
  if (overCap) return { response: overCap };

  if (!key) {
    return {
      needsKey: true,
      reply: `I'm ${name} — add your AI key (Claude or OpenAI) in Settings → AI Assistant and I'll come fully online. For now: what's the single most important thing you could move forward today? — ${name}`,
    };
  }

  try {
    const planId = await resolveMasterPlanId();
    const tz = await resolveUserTimeZone(input.tz ?? null);
    const [knowledge, history] = planId
      ? await Promise.all([buildAssistantKnowledge(planId, tz, { mailOwnerId: await currentMailOwner() }), loadHistory(planId, tz, channel ? { source: channel.source } : {})])
      : [{ text: "", answered: 0 }, []];

    const openai = aiClient(key);
    // The assistant can also DO things (tools). Not in the public demo, which is view-only.
    const canAct = !!planId && !isDemoRequest();
    const sys = assistantSystemPrompt(name, persona(name), knowledge, (page ? `\nThey are currently on the "${page}" part of the app.${planHint(page)}` : "") + (channel?.prompt ? `\n${channel.prompt}` : ""), [instructions, flag.hint].filter(Boolean).join("\n\n"), { notes, message, canAct, approvedHelp: await approvedHelpFor(message) });
    // One thing at a time: a request that starts from a specific task, reminder, checklist step or card begins on a
    // clean slate, and any other chat carries only its last few turns, so one item's details never leak into another.
    const focused = /^(Work on this (task|reminder)|Please do this next step now|Help me do this next step|Please change what you prepared|Please change ONE item only|Please prepare a reminder for me)/i.test(message);
    const recent = focused ? [] : history.slice(-6);
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [{ role: "system", content: sys }, ...recent, { role: "user", content: message }];
    const cards: ActionCard[] = [];
    const ctx = canAct ? { planId: planId as string, userEmail: (await sessionUser())?.email ?? null, db: createServerClient() } : null;
    let reply = "";
    let nudged = false;
    const usedOnce = new Set<string>();
    // Looking things up and preparing cards can take several steps (read the item, check the campaign, check
    // replies, then prepare). The LAST step never offers tools, so she always has to write her answer.
    const MAX_ROUNDS = 7;
    for (let round = 0; round < MAX_ROUNDS; round++) {
      const lastRound = round === MAX_ROUNDS - 1;
      if (lastRound && round > 0) {
        messages.push({ role: "user", content: "Now write your answer for the client from what you found. Do not call any more tools. If something could not be checked, say what and why." });
      }
      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages,
        max_tokens: canAct ? 1600 : 700,
        temperature: 0.5,
        ...(canAct && !lastRound ? { tools: openAiToolDefs(channel?.blocks) } : {}),
      });
      const msg = completion.choices[0]?.message;
      reply = msg?.content?.trim() ?? "";
      const calls = (msg?.tool_calls ?? []).filter((c) => c.type === "function");
      // The assistant said it prepared something but never called a tool: nothing exists to approve.
      // Push it once to actually do it, rather than showing the client a promise with no preview.
      if (!calls.length && ctx && cards.length === 0 && !nudged && (/\b(i['’]?ve prepared|i have prepared|i prepared|ready for your approval|press approve|prepared (it|this|that|the))\b/i.test(reply) || (reply.length > 300 && PLAN_WRITE_ASK.test(message)))) {
        nudged = true;
        messages.push({ role: "assistant", content: reply });
        messages.push({ role: "user", content: "You wrote this in the chat without calling a tool, so there is nothing for me to approve or save. Call read_plan if you need the section keys, then call update_plan_section (or the right tool) now with the complete text, and keep your chat reply to one short line." });
        reply = "";
        continue;
      }
      if (!calls.length || !ctx) break;
      messages.push({ role: "assistant", content: msg?.content ?? null, tool_calls: msg!.tool_calls });
      for (const c of calls) {
        const once = c.function.name === "fill_plan_answers";
        const out = channel?.blocks(c.function.name) ? "Not available here. Tell them this one stays inside the Command Suite, and to open the app for it." : once && usedOnce.has(c.function.name) ? "Already prepared in this reply; do not call it again." : await handleToolCall(c.function.name, pinPlan(c.function.name, c.function.arguments, page, message), ctx, cards);
        if (once) usedOnce.add(c.function.name);
        messages.push({ role: "tool", tool_call_id: c.id, content: out });
      }
      reply = "";
    }
    // A saved report lists the other cards prepared in this same reply (follow-up task, reminder...), so the report
    // card can show them live with their own Approve and Edit buttons.
    try {
      const rep = cards.find((c) => c.tool === "save_work_report" && typeof c.result?.report_id === "string" && c.result.report_id);
      if (rep && planId) {
        const others = cards.filter((c) => c.id !== rep.id && c.status === "proposed").map((c) => c.id);
        if (others.length) await createServerClient().from("assistant_reports").update({ related_action_ids: others }).eq("id", rep.result!.report_id as string).eq("master_plan_id", planId);
      }
    } catch (e) {
      console.error("link report cards:", e);
    }
    // On a plan page the card is pinned to that plan; if the chat text names a different plan, say it plainly instead.
    const pk = pageKind(page);
    if (pk && cards.some((c) => ["update_plan_section", "fill_plan_answers"].includes(c.tool))) {
      const labels: Record<string, string> = { business: "Business Plan", marketing: "Marketing Plan", sales: "Sales Plan", forecasting: "Forecast Plan" };
      if (Object.entries(labels).some(([k, l]) => k !== pk && reply.includes(l))) reply = "";
    }
    if (!reply && !cards.length) reply = `I looked into that but did not get to a clear answer. Please ask again, or ask for one smaller piece at a time. — ${name}`;
    if (!reply && cards.length) reply = cards.length === 1 ? "Here is what I would do. Review it and press Approve when you are ready." : "Here is what I would do. Review each one and press Approve when you are ready.";
    // Chat can never run a card: if the reply claims something was submitted while a card still waits, correct it.
    if (reply && ctx && claimsDone(reply) && !cards.some((c) => c.status === "executed")) {
      const { count } = await createServerClient().from("assistant_actions").select("id", { count: "exact", head: true }).eq("master_plan_id", planId as string).eq("status", "proposed");
      if (cards.some((c) => c.status === "proposed") || (count ?? 0) > 0) reply = NOT_YET_SENT(name);
    }
    // Whenever something waits for approval, the reply says exactly where to approve it.
    if (reply && cards.some((c) => c.status === "proposed") && !reply.includes("/assistant-approvals")) {
      reply = `${reply.trimEnd()}\n\nApprove it here: [Waiting for your approval](/assistant-approvals)`;
    } else if (reply && cards.some((c) => c.tool === "save_work_report" && c.status === "executed") && !reply.includes("/assistant-approvals")) {
      reply = `${reply.trimEnd()}\n\nYour checklist: [Open your checklist](/assistant-approvals)`;
    }
    if (planId && reply) await saveTurn(planId, source, shown, reply).catch((e) => console.error("saveTurn:", e));
    return { reply, actions: cards };
  } catch (e) {
    console.error("POST /api/mariposa:", e);
    return {
      reply: `I hit a snag reaching my brain just now — give me a moment and try again. — ${name}`,
    };
  }
}
