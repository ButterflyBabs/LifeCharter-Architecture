import type { ActionTool } from "./types";
import { CRM_TOOLS } from "./crm";
import { TASK_TOOLS } from "./tasks";
import { PIPELINE_TOOLS } from "./pipelines";
import { EMAIL_TOOLS } from "./email";
import { CONTENT_TOOLS } from "./content";
import { PAGE_TOOLS } from "./pages";
import { MEMORY_TOOLS } from "./memory";
import { PLAN_TOOLS } from "./plans";
import { PROJECT_TOOLS } from "./projects";
import { OFFER_TOOLS } from "./offers";
import { FINANCE_TOOLS } from "./finance";
import { BUILDER_TOOLS } from "./builders";
import { SOP_TOOLS } from "./sops";
import { REMINDER_TOOLS } from "./reminders";
import { WORK_TOOLS } from "./work";
import { CAMPAIGN_TOOLS } from "./campaigns";
import { PAYMENT_TOOLS } from "./payments";
import { COURSE_TOOLS } from "./courses";
import { ACADEMY_TOOLS } from "./academy";
import { AGREEMENT_TOOLS } from "./agreements";
import { CLIENT_WORK_TOOLS } from "./clientWork";
import { TEAM_TOOLS } from "./team";
import { lookUpAccountData } from "./accountData";
import { changeFeatureDirectory, readFeatureDirectory } from "./featureDirectory";

// Everything the assistant can do. Add a tool here and every client's assistant can use it
// (always behind the same preview + Approve step for anything that changes data).
export const ACTION_TOOLS: ActionTool[] = [...CRM_TOOLS, ...TASK_TOOLS, ...PIPELINE_TOOLS, ...EMAIL_TOOLS, ...CONTENT_TOOLS, ...PAGE_TOOLS, ...PLAN_TOOLS, ...PROJECT_TOOLS, ...OFFER_TOOLS, ...FINANCE_TOOLS, ...BUILDER_TOOLS, ...SOP_TOOLS, ...REMINDER_TOOLS, ...WORK_TOOLS, ...CAMPAIGN_TOOLS, ...PAYMENT_TOOLS, ...COURSE_TOOLS, ...ACADEMY_TOOLS, ...AGREEMENT_TOOLS, ...CLIENT_WORK_TOOLS, ...TEAM_TOOLS, ...MEMORY_TOOLS];

export const toolByName = (name: string) => ACTION_TOOLS.find((t) => t.name === name);

// Only for the owner's own Telegram assistant (lib/telegramServer.ts). Never offered in the app or to a client.
export const OWNER_TOOLS: ActionTool[] = [lookUpAccountData, readFeatureDirectory, changeFeatureDirectory];
/** For approving something already prepared, wherever it was prepared. */
export const preparedToolByName = (name: string) => toolByName(name) ?? OWNER_TOOLS.find((t) => t.name === name);

export const toolDef = (t: ActionTool) => ({
  type: "function" as const,
  function: { name: t.name, description: t.description, parameters: t.parameters },
});
export const openAiToolDefs = () => ACTION_TOOLS.map(toolDef);
