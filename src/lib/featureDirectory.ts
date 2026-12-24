// The Feature Directory's plain rules: no database, so they are tested (tests/feature-directory.test.ts) and shared
// by the page, its API and Eloise's tools.

export const AI_SUPPORT = { Yes: "AI-powered", Partial: "Has an AI button", No: "No AI" } as const;
export type AiSupport = keyof typeof AI_SUPPORT;

export interface FeatureFields {
  name: string;
  area: string;
  location: string;
  what: string;
  ai: AiSupport;
  ai_note: string;
}
export interface Feature extends FeatureFields {
  id: string;
  updated_by: string;
  updated_at: string;
}

const LIMITS = { name: 200, area: 60, location: 1000, what: 12000, ai_note: 12000 } as const;

/** Only the fields that were given, trimmed. Used for a change to one entry. */
export function cleanFeature(raw: Record<string, unknown>): Partial<FeatureFields> {
  const out: Partial<FeatureFields> = {};
  for (const k of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) if (typeof raw[k] === "string") out[k] = (raw[k] as string).trim().slice(0, LIMITS[k]);
  if (typeof raw.ai === "string" && raw.ai in AI_SUPPORT) out.ai = raw.ai as AiSupport;
  return out;
}

/** A whole new entry, or why it cannot be one. */
export function newFeature(raw: Record<string, unknown>): FeatureFields | { error: string } {
  const f = { location: "", what: "", ai: "No" as AiSupport, ai_note: "", ...cleanFeature(raw) };
  if (!f.name) return { error: "Give the feature a name." };
  if (!f.area) return { error: "Choose the area it belongs to." };
  return f as FeatureFields;
}

/** Reads the entries out of the old Claude page (its saved .html file, or its text). */
export function parseOldDirectory(text: string): FeatureFields[] | { error: string } {
  const start = text.indexOf("const D=[");
  const end = start < 0 ? -1 : text.indexOf("\n];", start);
  if (end < 0) return { error: "I can't find the feature list in that file. Choose the .html file saved from the old Feature Directory page." };
  let rows: unknown;
  try {
    rows = JSON.parse(text.slice(start + "const D=".length, end + 2));
  } catch {
    return { error: "The feature list in that file is damaged. Save the page again and retry." };
  }
  const out: FeatureFields[] = [];
  const seen = new Set<string>();
  for (const r of rows as unknown[][]) {
    if (!Array.isArray(r)) return { error: "The feature list in that file is not in the shape I expect." };
    const f = newFeature({ name: r[0], area: r[1], location: r[2], what: r[3], ai: r[4], ai_note: r[5] });
    if ("error" in f) return { error: `One entry could not be read: ${f.error}` };
    // The old page allowed two entries with one name; here a name is how an entry is found, so the second is numbered.
    const base = f.name;
    for (let n = 2; seen.has(f.name.toLowerCase()); n++) f.name = `${base} (${n})`;
    seen.add(f.name.toLowerCase());
    out.push(f);
  }
  return out;
}

/** Addresses that belong to the business itself; any other email in an entry is somebody's personal detail. */
const OWN_EMAIL = /@(lccommandsuite|amilynnecarroll|lifecharter)\.[a-z.]+$/i;

const NOT_WORD = new RegExp("[^\\p{L}\\p{N}]+", "gu"); // built this way for the older compile target

/** Why Eloise may not write this: it carries a client's name or someone's email. Null when it is fine. */
export function personalDetail(text: string, clientNames: string[]): string | null {
  const email = (text.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) ?? []).find((e) => !OWN_EMAIL.test(e.replace(/\.$/, "")));
  if (email) return "it contains someone's email address";
  const flat = ` ${text.toLowerCase().replace(NOT_WORD, " ")} `;
  const hit = clientNames.some((n) => {
    const words = n.toLowerCase().replace(NOT_WORD, " ").trim();
    return words.includes(" ") && flat.includes(` ${words} `); // full names only: a first name alone could be any word
  });
  return hit ? "it names a client" : null;
}
